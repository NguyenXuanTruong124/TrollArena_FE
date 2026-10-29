import axiosInstance from './axiosInstance'

/**
 * Service quản lý nạp tiền & thanh toán (Payments API)
 */
const paymentService = {
  /**
   * Lấy danh sách gói nạp Gems và tỷ lệ quy đổi
   * GET /api/payments/packages
   * @returns {Promise<{ packages: Array, conversionRateText: string }>}
   */
  getPackages: () => {
    return axiosInstance.get('/api/payments/packages')
  },

  /**
   * Khởi tạo phiên thanh toán nạp tiền PayOS
   * POST /api/payments
   * @param {{ packageId: string, amount: number, returnUrl?: string, cancelUrl?: string }} data
   * @returns {Promise<{ success: boolean, checkoutUrl: string, qrCode: string, transactionId: string, orderCode: number, amount: number, gemAmount: number, packageName: string, description: string, accountName: string, accountNumber: string, bin: string, status: string }>}
   */
  createPayment: (data) => {
    const payload = {
      packageId: data.packageId,
      amount: data.amount,
    }
    if (data.returnUrl) payload.returnUrl = data.returnUrl
    if (data.cancelUrl) payload.cancelUrl = data.cancelUrl

    return axiosInstance.post('/api/payments', payload)
  },

  /**
   * Xem lịch sử nạp tiền của người chơi hiện tại (Player Payment History)
   * GET /api/payments/history
   * @param {{ page?: number, limit?: number }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getPaymentHistory: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    return axiosInstance.get('/api/payments/history', { params: query })
  },

  /**
   * Hủy đơn nạp tiền (Cancel Payment Order)
   * POST /api/payments/:orderCode/cancel
   * @param {string|number} orderCode
   * @returns {Promise<{ message: string, transactionId: string, orderCode: string, status: string }>}
   */
  cancelPayment: (orderCode) => {
    return axiosInstance.post(`/api/payments/${orderCode}/cancel`)
  },
/**
   * Tra cứu chi tiết đơn nạp và kích hoạt đồng bộ trạng thái PayOS
   * GET /api/payments/:transactionId
   * @param {string|number} orderCodeOrId
   */
  getPaymentDetail: (orderCodeOrId) => {
    return axiosInstance.get(`/api/payments/${orderCodeOrId}`)
  },

  /**
   * Xem lịch sử giao dịch nạp tiền (Admin Get Transactions)
   * @param {{ page?: number, limit?: number, search?: string, status?: string }} [params]
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, data: Array }>}
   */
  getPayments: (params = {}) => {
    const query = {
      page: params.page || 1,
      limit: params.limit || 20,
    }
    if (params.search?.trim()) query.search = params.search.trim()
    if (params.status && params.status !== 'all') query.status = params.status

    return axiosInstance.get('/api/admin/payments', { params: query })
  },
}

export default paymentService
