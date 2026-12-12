import axios from 'axios'

import { tokenService } from '@zoho-studio/auth'
import { getProjectSettings } from '@zoho-studio/core'

import { assertCrmRequestAllowed } from './crm-writes'

declare module 'axios' {
    interface AxiosRequestConfig {
        /** A CRM API version for this request only, e.g. `v7`, for an endpoint the project's version answers differently. */
        apiVersion?: string
    }
}

const crmClient = axios.create()

crmClient.interceptors.request.use(async (config) => {
    assertCrmRequestAllowed(config.method, config.url)

    const { settings } = await getProjectSettings()

    config.baseURL = `${settings.api.baseUrl}/crm/${config.apiVersion ?? settings.api.version}`
    // Every CRM request is authorized here, so no request has to know about tokens.
    config.headers.set('Authorization', `Zoho-oauthtoken ${await tokenService.getAccessToken()}`)

    return config
})

export { crmClient }
