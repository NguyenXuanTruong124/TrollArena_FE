import axiosInstance from './axiosInstance'

const base = '/api/admin/server-manager'
const privateRequest = { sensitive: true, timeout: 40000 }

export class ServerManagerApiError extends Error {}

const serverManagerService = {
  overview: async (signal) => {
    let value
    try {
      value = await axiosInstance.get(base + '/overview', { ...privateRequest, signal })
    } catch (error) {
      if (error.response?.status === 404) {
        if (typeof error.response.data?.message === 'string' && error.response.data.message.startsWith('Server management request failed')) {
          throw new ServerManagerApiError('The backend is reachable, but its VM management endpoint is unavailable. Check the agent configuration.')
        }
        throw new ServerManagerApiError('Server Control is not available on this backend. Deploy the updated BE and try again.')
      }
      if (error.response?.status === 503 && error.response.data?.message === 'Server management agent is unavailable') {
        throw new ServerManagerApiError('The backend is reachable, but the VM management service is unavailable.')
      }
      if (error.response?.status === 504 && error.response.data?.message === 'Server management agent timed out') {
        throw new ServerManagerApiError('The VM management service timed out. Please try again shortly.')
      }
      throw error
    }
    if (!value || typeof value !== 'object' || !Array.isArray(value.rooms) || typeof value.backend !== 'boolean') {
      throw new ServerManagerApiError('The backend did not return Server Control data. Check the BE API address and deployment.')
    }
    return value
  },
  job: (id, signal) => axiosInstance.get(base + '/jobs/' + encodeURIComponent(id), { ...privateRequest, signal }),
  submit: (body) => axiosInstance.post(base + '/jobs', body, privateRequest),
  closeRoom: (id) => axiosInstance.post(base + '/rooms/' + encodeURIComponent(id) + '/close', {}, privateRequest),
  environment: (app, signal) => axiosInstance.get(base + '/env', { ...privateRequest, signal, params: { app } }),
  download: (id) => axiosInstance.get(base + '/client-builds/' + encodeURIComponent(id) + '/download', {
    ...privateRequest, responseType: 'blob', timeout: 600000,
  }),
}
export default serverManagerService
