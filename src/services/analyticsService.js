import axiosInstance from './axiosInstance'

/**
 * Service quản lý thống kê & phân tích dữ liệu Admin (Analytics)
 */
const analyticsService = {
  /**
   * Lấy dữ liệu thống kê tổng quan doanh thu và người dùng (DAU, Doanh thu ngày/tháng, Chart 7 ngày)
   * GET /api/admin/analytics/overview
   * @returns {Promise<{
   *   revenue: { today: number, thisMonth: number, lastMonth: number, total: number, totalTransactions: number, growthPercent: number },
   *   users: { todayActiveUsers: number, monthActiveUsers: number, totalUsers: number, newUsersToday: number, newUsersThisMonth: number },
   *   dailyStats: Array<{ date: string, dayOfWeek: string, fullDate: string, revenue: number, logins: number }>
   * }>}
   */
  getOverview: () => {
    return axiosInstance.get('/api/admin/analytics/overview')
  },
}

export default analyticsService

