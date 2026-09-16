import axiosInstance from './axiosInstance'

/**
 * Service quản lý giao dịch nạp tiền (Admin Payments API)
 */
const paymentService = {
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
