import axiosInstance from './axiosInstance'

const appVersionService = {
  getAppVersions: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.component && params.component !== 'all') query.component = params.component
    if (params.platform && params.platform !== 'all') query.platform = params.platform
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/app-versions', { params: query })
  },

  getAppVersionDetail: (id) => {
    return axiosInstance.get(`/api/admin/app-versions/${id}`)
  },

  createAppVersion: (data) => {
    return axiosInstance.post('/api/admin/app-versions', {
      component: data.component || 'client',
      platform: data.platform || 'all',
      versionCode: String(data.versionCode),
      isMandatoryUpdate: Boolean(data.isMandatoryUpdate),
      downloadUrl: data.downloadUrl || '',
      status: data.status || 'active',
      releaseNotes: data.releaseNotes || '',
    })
  },

  updateAppVersion: (id, data) => {
    const payload = {}
    if (data.component !== undefined) payload.component = data.component
    if (data.platform !== undefined) payload.platform = data.platform
    if (data.versionCode !== undefined) payload.versionCode = String(data.versionCode)
    if (data.isMandatoryUpdate !== undefined) payload.isMandatoryUpdate = Boolean(data.isMandatoryUpdate)
    if (data.downloadUrl !== undefined) payload.downloadUrl = data.downloadUrl
    if (data.status !== undefined) payload.status = data.status
    if (data.releaseNotes !== undefined) payload.releaseNotes = data.releaseNotes

    return axiosInstance.patch(`/api/admin/app-versions/${id}`, payload)
  },

  deleteAppVersion: (id) => {
    return axiosInstance.delete(`/api/admin/app-versions/${id}`)
  },

  checkUpdate: (params) => {
    return axiosInstance.get('/api/app-versions/check-update', {
      params: {
        component: params.component,
        platform: params.platform,
        currentVersion: params.currentVersion,
      },
    })
  },
}

export default appVersionService
