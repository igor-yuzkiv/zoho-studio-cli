import type {
    AreaId,
    ApiDocsServiceSummary,
    ArtifactGroupSummary,
    ArtifactIndexEntry,
    GitState,
    LoginRequest,
    LoginState,
    ProjectInfo,
    PullChangeRecord,
    PullOptionName,
    PullRun,
} from '@cli/commands/browser/browser.types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { api, ApiRequestError, subscribeToServerEvents } from '@web/api/api.client'
import { createArtifactLookup, gitStatusByArtifact, groupGitChanges } from '@web/utils/git-changes'

export const areaLabels: Record<AreaId, string> = {
    crm: 'Zoho CRM',
}

type QueuedPull = { group: ArtifactGroupSummary; options: Partial<Record<PullOptionName, string>> }

export const useProjectStore = defineStore('project', () => {
    const project = ref<ProjectInfo | null>(null)
    const groups = ref<ArtifactGroupSummary[]>([])
    const runs = ref<PullRun[]>([])
    const loadError = ref<string | null>(null)
    /** Bumped after every finished pull, so open views know to reload their files. */
    const dataVersion = ref(0)
    const pendingPulls = ref<QueuedPull[]>([])
    const loginState = ref<LoginState>({ status: 'idle' })

    const docsServices = ref<ApiDocsServiceSummary[]>([])
    const widgetCount = ref<number | null>(null)
    /** Read when the global search first opens and again after every pull. */
    const artifactIndex = ref<ArtifactIndexEntry[] | null>(null)

    /** What every recorded pull changed, CLI runs included; newest first. */
    const pullRecords = ref<PullChangeRecord[]>([])

    async function loadPullRecords() {
        pullRecords.value = await api.getPullChangeRecords().catch(() => [])
    }

    /** Read on load, after every pull and when the tab gets focus again, since commits happen outside the page. */
    const git = ref<GitState>({ available: false })

    let gitRequest = 0

    /** Only the newest answer counts: focus, the popover and a finished pull can ask at once. */
    async function loadGit() {
        const request = ++gitRequest
        const state = await api.getGit().catch(() => ({ available: false as const }))
        if (request !== gitRequest) return
        git.value = state
        // Changed files are shown as artifacts, which needs the index.
        if (git.value.available && git.value.changes.length && !artifactIndex.value) await loadArtifactIndex()
    }

    async function loadArtifactIndex() {
        artifactIndex.value = await api.getArtifacts()
    }

    const findArtifact = computed(() => createArtifactLookup(artifactIndex.value ?? [], groups.value))
    const gitSections = computed(() =>
        git.value.available ? groupGitChanges(git.value.changes, findArtifact.value, groups.value) : []
    )
    /** By the artifact's file relative to `data/`, for the uncommitted mark in its head. */
    const gitStatuses = computed(() =>
        git.value.available ? gitStatusByArtifact(git.value.changes, findArtifact.value) : new Map()
    )

    const currentRun = computed(() => runs.value.find((run) => run.status === 'running') ?? null)
    const latestRun = computed(() => runs.value[0] ?? null)

    async function load() {
        try {
            const [projectInfo, groupSummaries, recentRuns, currentLogin] = await Promise.all([
                api.getProject(),
                api.getGroups(),
                api.getPulls(),
                api.getLogin(),
            ])
            project.value = projectInfo
            groups.value = groupSummaries
            runs.value = recentRuns
            loginState.value = currentLogin
            loadError.value = null
            void loadPullRecords()
            void loadGit()
            docsServices.value = await api.getApiDocsServices().catch(() => [])
            widgetCount.value = await api
                .getWidgets()
                .then((widgets) => widgets.length)
                .catch(() => null)
        } catch (error) {
            loadError.value = error instanceof Error ? error.message : String(error)
        }
    }

    async function refreshGroups() {
        groups.value = await api.getGroups()
    }

    function findGroup(area: string, id: string): ArtifactGroupSummary | undefined {
        return groups.value.find((group) => group.area === area && group.id === id)
    }

    async function startPull(group: ArtifactGroupSummary, options: Partial<Record<PullOptionName, string>> = {}) {
        const run = await api.startPull({ area: group.area, group: group.id, options })
        upsertRun(run)

        return run
    }

    async function startPullAll(area: AreaId) {
        await startPullSequence(groups.value.filter((group) => group.area === area))
    }

    /** The server runs one pull at a time, so the groups are queued here and started run by run. */
    async function startPullSequence(
        sequence: ArtifactGroupSummary[],
        options: Partial<Record<PullOptionName, string>> = {}
    ) {
        pendingPulls.value = sequence.map((group) => ({ group, options }))
        await startNextQueuedPull()
    }

    /** Started from a finished run; a group the server refused stays first in the queue for the next one. */
    async function startNextQueuedPull() {
        const next = pendingPulls.value[0]

        if (!next || currentRun.value) {
            return
        }

        try {
            await startPull(next.group, next.options)
            pendingPulls.value.shift()
        } catch (error) {
            if (!(error instanceof ApiRequestError && error.status === 409)) {
                pendingPulls.value = []
                throw error
            }
        }
    }

    function upsertRun(run: PullRun) {
        const index = runs.value.findIndex(({ id }) => id === run.id)

        if (index === -1) {
            runs.value.unshift(run)
        } else if (!runs.value[index]?.finishedAt || run.finishedAt) {
            // The answer to a POST can arrive after the event that finished the same run; it must not revive it.
            runs.value[index] = run
        }
    }

    async function startLogin(loginRequest: LoginRequest) {
        const previousStatus = loginState.value.status
        const state = await api.startLogin(loginRequest)

        // The event stream may already have moved past `starting` by the time this answer arrives.
        if (loginState.value.status === previousStatus) {
            loginState.value = state
        }
    }

    function listen() {
        return subscribeToServerEvents(async (event) => {
            if (event.type === 'login') {
                loginState.value = event.state

                if (event.state.status === 'done') {
                    project.value = await api.getProject()
                }

                return
            }

            const previousStatus = runs.value.find(({ id }) => id === event.run.id)?.status
            upsertRun(event.run)

            if (event.run.status !== 'running' && previousStatus !== event.run.status) {
                await refreshGroups()
                dataVersion.value++
                if (artifactIndex.value) await loadArtifactIndex()
                await loadPullRecords()
                await loadGit()
                await startNextQueuedPull().catch((error) => {
                    loadError.value = error instanceof Error ? error.message : String(error)
                })
            }
        })
    }

    return {
        project,
        groups,
        runs,
        loadError,
        dataVersion,
        pendingPulls,
        loginState,
        docsServices,
        widgetCount,
        artifactIndex,
        loadArtifactIndex,
        pullRecords,
        loadPullRecords,
        git,
        loadGit,
        findArtifact,
        gitSections,
        gitStatuses,
        currentRun,
        latestRun,
        load,
        listen,
        findGroup,
        startPull,
        startPullAll,
        startPullSequence,
        startLogin,
    }
})
