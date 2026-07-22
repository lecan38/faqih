/**
 * DashboardManager - Mengelola tampilan statistik dan aktivitas dasbor utama
 */
class DashboardManager {
  /**
 * Mengambil data statistik ringkasan dashboard
 * @returns {object}
 */
static async getStats() {
    const templates = await TemplateManager.getTemplates();

    const contacts = await ContactManager.getContacts();
const todaySent = await HistoryManager.getTodayBroadcastCount();

return {
    totalContacts: contacts.length,
    totalTemplates: templates.length,
    todaySent: todaySent,
    remainingQuota: await BroadcastManager.getRemainingBroadcasts()
};
}

  /**
   * Me-render statistik ke elemen-elemen DOM
   */
  static async renderStats() {
    const stats = await this.getStats();

    const totalContactsEl = document.getElementById('stat-total-contacts');
    const totalTemplatesEl = document.getElementById('stat-total-templates');
    const todayBroadcastEl = document.getElementById('stat-today-broadcast');
    const remainingQuotaEl = document.getElementById('stat-remaining-quota');

    if (totalContactsEl) totalContactsEl.textContent = stats.totalContacts;
    if (totalTemplatesEl) totalTemplatesEl.textContent = stats.totalTemplates;
    if (todayBroadcastEl) todayBroadcastEl.textContent = stats.todaySent;
    if (remainingQuotaEl) remainingQuotaEl.textContent = stats.remainingQuota;
  }

  /**
   * Me-render riwayat aktivitas broadcast terbaru (maksimal 5 entri)
   */
  static async renderRecentHistory() {
    const listBody = document.getElementById('dashboard-history-list');
    if (!listBody) return;

    listBody.innerHTML = '';
    const history = await HistoryManager.getHistory();
    const lastLogs = history.slice(0, 5);

    if (lastLogs.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 32px; color: var(--text-secondary);">
            Belum ada riwayat aktivitas broadcast hari ini.
          </td>
        </tr>
      `;
      return;
    }

    lastLogs.forEach(log => {
      const statusBadge = log.status === 'Berhasil dibuka' 
        ? `<span class="badge badge-success">${log.status}</span>`
        : `<span class="badge badge-danger">${log.status}</span>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-family: var(--font-sans); font-size: 0.8rem; color: var(--text-secondary);">${log.date} ${log.time.substring(0, 5)}</td>
        <td style="font-weight: 500;">${log.contactName}</td>
        <td style="font-family: var(--font-mono);">${log.contactNumber}</td>
        <td><span class="badge badge-default">${log.templateTitle}</span></td>
        <td>${statusBadge}</td>
      `;
      listBody.appendChild(tr);
    });
  }
}

window.DashboardManager = DashboardManager;
