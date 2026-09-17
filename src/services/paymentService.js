import axiosInstance from './axiosInstance'
import config from '@/utils/config'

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
      returnUrl: data.returnUrl || config.payment.returnUrl,
      cancelUrl: data.cancelUrl || config.payment.cancelUrl,
    }
    return axiosInstance.post('/api/payments', payload)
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
