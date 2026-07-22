/**
 * Helper - Utilitas umum, format nomor, template parser, ripple effect
 */
class Helper {
  /**
   * Membersihkan nomor WhatsApp: hanya angka, 08... -> 628...
   * @param {string} phone 
   * @returns {string}
   */
  static formatWhatsAppNumber(phone) {
    if (!phone) return '';
    // Hilangkan semua karakter selain angka
    let cleaned = phone.toString().replace(/\D/g, '');
    
    // Ubah 08 menjadi 628
    if (cleaned.startsWith('08')) {
      cleaned = '628' + cleaned.substring(2);
    }
    
    // Jika tidak diawali 62 dan dimulai dengan 8, tambahkan 62
    if (cleaned.startsWith('8')) {
      cleaned = '628' + cleaned.substring(1);
    }
    
    return cleaned;
  }

  /**
   * Validasi dasar nomor HP
   * @param {string} phone 
   * @returns {boolean}
   */
  static isValidPhoneNumber(phone) {
    const cleaned = this.formatWhatsAppNumber(phone);
    // Nomor WA minimal 10 digit, maksimal 15 digit setelah diformat ke 628...
    return cleaned.length >= 10 && cleaned.length <= 15;
  }

  /**
   * Parse isi template dengan data kontak
   * @param {string} templateStr 
   * @param {object} contact 
   * @returns {string}
   */
  static parseTemplate(templateStr, contact) {
    if (!templateStr) return '';
    let parsed = templateStr;
    parsed = parsed.replace(/{nama}/gi, contact.name || '');
    parsed = parsed.replace(/{nomor}/gi, contact.number || '');
    parsed = parsed.replace(/{kategori}/gi, contact.category || '');
    return parsed;
  }

  /**
   * Format tanggal ke bentuk DD-MM-YYYY
   * @param {Date|string} date 
   * @returns {string}
   */
  static formatDate(date) {

    return new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(new Date(date));

}

  /**
   * Format waktu ke HH:MM:SS
   * @param {Date|string} date 
   * @returns {string}
   */
  static formatTime(date) {

    return new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).format(new Date(date));

}

  /**
   * Membuat ID unik
   * @returns {string}
   */
  static generateId() {
    return 'id_' + Math.random().toString(36).substring(2, 11);
  }

  /**
   * Membuat efek ripple pada tombol
   * @param {MouseEvent} event 
   */
  static createRipple(event) {
    if (!event) return;

    let button = event.currentTarget;
    if (!button || button === document || typeof button.getBoundingClientRect !== 'function') {
      if (event.target && typeof event.target.closest === 'function') {
        button = event.target.closest('.btn') || event.target.closest('.menu-item') || event.target;
      } else {
        button = event.target;
      }
    }

    if (!button || typeof button.getBoundingClientRect !== 'function') {
      return;
    }

    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth || 0, button.clientHeight || 0);
    const radius = diameter / 2;

    const rect = button.getBoundingClientRect();
    
    // Handle programmatic clicks (clientX/Y may be undefined or 0)
    const clientX = (typeof event.clientX === 'number' && event.clientX !== 0) ? event.clientX : rect.left + rect.width / 2;
    const clientY = (typeof event.clientY === 'number' && event.clientY !== 0) ? event.clientY : rect.top + rect.height / 2;

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${clientX - rect.left - radius}px`;
    circle.style.top = `${clientY - rect.top - radius}px`;
    circle.classList.add('ripple-effect');

    // Hapus ripple lama jika ada
    const oldRipple = button.querySelector('.ripple-effect');
    if (oldRipple) {
      oldRipple.remove();
    }

    button.appendChild(circle);
  }
}

window.Helper = Helper;
