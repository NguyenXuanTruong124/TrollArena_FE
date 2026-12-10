import axiosInstance from './axiosInstance'

const paymentService = {
  getPackages: () => {
    return axiosInstance.get('/api/payments/packages')
  },

  createPayment: (data) => {
    const payload = {
      packageId: data.packageId,
      amount: data.amount,
    }
    if (data.returnUrl) payload.returnUrl = data.returnUrl
    if (data.cancelUrl) payload.cancelUrl = data.cancelUrl

    return axiosInstance.post('/api/payments', payload)
  },

  getPaymentHistory: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    return axiosInstance.get('/api/payments/history', { params: query })
  },

  cancelPayment: (orderCode) => {
    return axiosInstance.post(`/api/payments/${orderCode}/cancel`)
  },
  getPaymentDetail: (orderCodeOrId) => {
    return axiosInstance.get(`/api/payments/${orderCodeOrId}`)
  },

  getPayments: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/payments', { params: query })
  },

  getMyShopPurchases: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    return axiosInstance.get('/api/shop/purchases', { params: query })
  },

  getAdminShopPurchases: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.currency && params.currency !== 'all') query.currency = params.currency
    if (params.userId?.trim()) query.userId = params.userId.trim()
    if (params.sortBy) query.sortBy = params.sortBy
    if (params.sortOrder) query.sortOrder = params.sortOrder

    return axiosInstance.get('/api/admin/purchases', { params: query })
  },
}

export default paymentService
