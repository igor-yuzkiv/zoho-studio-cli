import { createRouter, createWebHashHistory } from 'vue-router'

import DocsView from '@web/views/DocsView.vue'
import GroupView from '@web/views/GroupView.vue'
import OverviewView from '@web/views/OverviewView.vue'
import PullHistoryView from '@web/views/PullHistoryView.vue'
import WidgetsView from '@web/views/WidgetsView.vue'

// Hash history keeps every route a request for index.html, so the server needs no SPA fallback.
export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', name: 'home', component: OverviewView },
        { path: '/widgets', name: 'widgets', component: WidgetsView },
        { path: '/docs/:service?', name: 'docs', component: DocsView, props: true },
        { path: '/pulls', name: 'pulls', component: PullHistoryView },
        { path: '/:area/:group', name: 'group', component: GroupView, props: true },
    ],
})
