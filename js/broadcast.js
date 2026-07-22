/**
 * BroadcastManager - Mengelola antrean broadcast, batas harian, dan pembukaan WhatsApp
 */
class BroadcastManager {
  static MAX_DAILY_LIMIT = 100;

  /**
   * Mendapatkan jumlah sisa broadcast hari ini
   * @returns {number}
   */
  static async getRemainingBroadcasts() {

    const count = await HistoryManager.getTodayBroadcastCount();

    return Math.max(0, this.MAX_DAILY_LIMIT - count);

}

  /**
   * Memeriksa apakah masih bisa melakukan broadcast hari ini
   * @returns {boolean}
   */
  static async canBroadcast() {

    return (await this.getRemainingBroadcasts()) > 0;

}

  /**
   * Menghasilkan URL WhatsApp api / send
   * @param {string} number - Nomor WA yang sudah bersih (628...)
   * @param {string} message - Pesan yang sudah diparse dan siap dikirim
   * @returns {string}
   */
  static generateWhatsAppLink(number, message) {
    const encodedText = encodeURIComponent(message);
    // Menggunakan api.whatsapp.com untuk kompatibilitas terbaik di desktop & mobile
    return `https://api.whatsapp.com/send?phone=${number}&text=${encodedText}`;
  }

  /**
   * Melakukan proses broadcast (Membuka tab WhatsApp, mencatat riwayat, menambah count harian)
   * @param {object} contact - Data kontak
   * @param {object} template - Data template (bisa null jika pesan manual kustom)
   * @param {string} customMessage - Isi pesan final (jika sudah diedit oleh pengguna di preview)
   * @param {string} link - Link yang dimasukkan di urutan no 3
   * @returns {{success: boolean, message: string, url?: string}}
   */
  static async sendBroadcast(contact, template, customMessage = '', link = '') {
    if (!(await this.canBroadcast())) {
    return {
        success: false,
        message: 'Batas broadcast hari ini telah tercapai (Maksimal 100 broadcast per hari).'
    };
}

    if (!contact || !contact.number) {
      return { success: false, message: 'Kontak tidak valid!' };
    }

    // Gunakan pesan kustom atau parse dari template
    let finalMessage = customMessage;
    if (!finalMessage && template) {
      finalMessage = Helper.parseTemplate(template.message, contact);
    }

    // Ganti [Link Anda] dengan link
    if (link && finalMessage) {
      finalMessage = finalMessage.replace(/\[Link Anda\]/gi, link);
    }

    if (!finalMessage) {
      return { success: false, message: 'Isi pesan kosong!' };
    }

    const cleanNumber = Helper.formatWhatsAppNumber(contact.number);
    const waUrl = this.generateWhatsAppLink(cleanNumber, finalMessage);

    // Buka WhatsApp di tab baru
    window.open(waUrl, '_blank');

    // Catat ke riwayat
    await HistoryManager.addHistory(
    contact.name,
    cleanNumber,
    template ? template.title : 'Pesan Manual/Kustom',
    'Berhasil dibuka'
);

  

    return { 
      success: true, 
      message: `Pesan untuk ${contact.name} berhasil disiapkan di WhatsApp!`,
      url: waUrl 
    };
  }

  /**
   * Mencatat pembatalan broadcast ke riwayat
   * @param {object} contact 
   * @param {object} template 
   */
  static async cancelBroadcast(contact, template) {
    if (!contact) return;
    const cleanNumber = Helper.formatWhatsAppNumber(contact.number);
    await HistoryManager.addHistory(
    contact.name,
    cleanNumber,
    template ? template.title : 'Pesan Manual/Kustom',
    'Dibatalkan'
);
  }
}

window.BroadcastManager = BroadcastManager;
