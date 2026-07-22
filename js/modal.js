/**
 * Modal - Kontrol modal popup dengan animasi transisi yang mulus
 */
class Modal {
  /**
   * Membuka modal berdasarkan ID modal
   * @param {string} modalId 
   */
  static open(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.add('show');
    document.body.classList.add('modal-open');

    // Focus input pertama di dalam modal jika ada
    const firstInput = modal.querySelector('input, select, textarea');
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 100);
    }
  }

  /**
   * Menutup modal berdasarkan ID modal
   * @param {string} modalId 
   */
  static close(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.remove('show');
    
    // Check if there are other open modals
    const openModals = document.querySelectorAll('.modal-overlay.show');
    if (openModals.length === 0) {
      document.body.classList.remove('modal-open');
    }
  }

  /**
   * Inisialisasi pendengar event klik di luar modal untuk menutupnya
   */
  static init() {
    document.addEventListener('click', (e) => {
      // Jika yang diklik adalah overlay modal (background-nya) atau tombol close modal
      if (e.target.classList.contains('modal-overlay')) {
        this.close(e.target.id);
      }
      
      const closeBtn = e.target.closest('.modal-close-btn');
      if (closeBtn) {
        const modal = closeBtn.closest('.modal-overlay');
        if (modal) {
          this.close(modal.id);
        }
      }
    });

    // Support ESC key to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openModals = document.querySelectorAll('.modal-overlay.show');
        openModals.forEach(modal => {
          this.close(modal.id);
        });
      }
    });
  }
}

window.Modal = Modal;
