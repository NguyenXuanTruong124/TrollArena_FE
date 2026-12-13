import axiosInstance from './axiosInstance'

const base = '/api/admin/server-manager'
const privateRequest = { sensitive: true, timeout: 40000 }

export class ServerManagerApiError extends Error {}

const managerRequest = (promise) => promise.catch((error) => {
  const message = error.response?.data?.message
  if (typeof message === 'string' && (message.startsWith('Remote VM ') ||
    message.startsWith('The configured VM account ') || message.startsWith('The remote BE ') ||
    message === 'Remote management forwarding loop detected')) {
    const explained = new ServerManagerApiError(message)
    explained.response = error.response
    throw explained
  }
  throw error
})

const serverManagerService = {
  overview: async (signal) => {
    let value
    try {
      value = await managerRequest(axiosInstance.get(base + '/overview', { ...privateRequest, signal }))
    } catch (error) {
      if (error instanceof ServerManagerApiError) throw error
      if (error.response?.status === 404) {
        if (typeof error.response.data?.message === 'string' && error.response.data.message.startsWith('Server management request failed')) {
          throw new ServerManagerApiError('The backend is reachable, but its VM management endpoint is unavailable. Check the agent configuration.')
        }
        throw new ServerManagerApiError('Server Control is not available on this backend. Deploy the updated BE and try again.')
      }
      if (error.response?.status === 503 && error.response.data?.message === 'Server management agent is unavailable') {
        throw new ServerManagerApiError('The backend is reachable, but its local management agent is unavailable. If this BE runs on your laptop, configure SERVER_MANAGER_REMOTE_URL, SERVER_MANAGER_REMOTE_USERNAME and SERVER_MANAGER_REMOTE_PASSWORD in BE .env, then restart BE.')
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
  job: (id, signal) => managerRequest(axiosInstance.get(base + '/jobs/' + encodeURIComponent(id), { ...privateRequest, signal })),
  submit: (body) => managerRequest(axiosInstance.post(base + '/jobs', body, privateRequest)),
  closeRoom: (id) => managerRequest(axiosInstance.post(base + '/rooms/' + encodeURIComponent(id) + '/close', {}, privateRequest)),
  environment: (app, signal) => managerRequest(axiosInstance.get(base + '/env', { ...privateRequest, signal, params: { app } })),
  download: (id) => managerRequest(axiosInstance.get(base + '/client-builds/' + encodeURIComponent(id) + '/download', {
    ...privateRequest, responseType: 'blob', timeout: 600000,
  })),
}
export default serverManagerService
