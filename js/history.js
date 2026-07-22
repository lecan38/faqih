/**
 * HistoryManager - Mengelola riwayat pengiriman broadcast (buka WA/batal)
 */
class HistoryManager {
  static async getHistory() {

    const data = await CloudHistory.getAll();
    console.log(data);

    return data.map(h => ({
        id: h.id,
        user_id: h.user_id,
        date: Helper.formatDate(new Date(h.created_at)),
        time: Helper.formatTime(new Date(h.created_at)),
        contactName: h.contact_name,
        contactNumber: h.phone,
        templateTitle: h.template_name,
        status: h.status
    }));

}

  static async saveHistory(history) {
    return true;
}

  /**
   * Menambahkan riwayat pengiriman baru
   * @param {string} contactName 
   * @param {string} contactNumber 
   * @param {string} templateTitle 
   * @param {'Berhasil dibuka'|'Dibatalkan'} status 
   * @returns {object} data riwayat baru
   */
  static async addHistory(contactName, contactNumber, templateTitle, status) {

    const activeUser = StorageManager.getActiveUser();

    const newLog = {
    user_id: activeUser.id,
    contactName,
    contactNumber,
    templateTitle: templateTitle || "Tanpa Template (Pesan Manual)",
    status
};

    const ok = await CloudHistory.add(newLog);

    return ok ? newLog : null;

}

  /**
   * Menghapus semua riwayat
   */
  static async clearHistory() {
    return await CloudHistory.clear();
}

  /**
   * Mendapatkan total broadcast hari ini
   * @returns {number}
   */
  static async getTodayBroadcastCount() {

    return await CloudHistory.getTodayCount();

}
}

window.HistoryManager = HistoryManager;
