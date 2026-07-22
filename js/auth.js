/**
 * AuthManager - Mengelola otentikasi login, sesi aktif, dan pengalihan halaman
 */
class AuthManager {
  /**
   * Memeriksa status login dan mengarahkan pengguna ke halaman yang sesuai
   * @param {'login'|'dashboard'|'gateway'} pageType 
   */
  static checkAuthAndRedirect(pageType) {
    const activeUser = StorageManager.getActiveUser();

    if (pageType === 'gateway') {
      if (activeUser) {
        window.location.replace('dashboard.html');
      } else {
        window.location.replace('login.html');
      }
    } else if (pageType === 'login') {
      if (activeUser) {
        window.location.replace('dashboard.html');
      }
    } else if (pageType === 'dashboard') {
      if (!activeUser) {
        window.location.replace('login.html');
      }
    }
  }

  /**
   * Registrasi event untuk form login
   */
  static initLoginEvents() {
    const loginForm = document.getElementById('form-login');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const usernameInput = document.getElementById('login-username');
      const passwordInput = document.getElementById('login-password');
      
      if (!usernameInput || !passwordInput) return;
      
      const username = usernameInput.value.trim();
      const password = passwordInput.value;
      
      const { data: matchedUser, error } = await supabaseClient
    .from("users")
    .select("*")
    .eq("username", username.trim())
    .eq("password", password)
    .single();


if (error || !matchedUser) {
    Toast.error("Username atau password salah.");
    return;
}
      
      if (matchedUser) {

    StorageManager.setActiveUser(matchedUser);

    Toast.success(`Selamat datang kembali, ${matchedUser.full_name}!`);
        
        // Bersihkan input
        usernameInput.value = '';
        passwordInput.value = '';
        
        // Alihkan ke dashboard
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 800);
      } else {
        Toast.error('Username atau password salah.');
      }
    });
  }

  /**
   * Registrasi event untuk tombol logout
   */
  static initLogoutEvents() {
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        StorageManager.clearActiveUser();
        Toast.info('Anda telah keluar dari aplikasi.');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 800);
      });
    }
  }
}

/**
 * UserManager - Mengelola manajemen pengguna (User) untuk login dan kontrol akses
 */
class UserManager {
  /**
   * Mengambil semua pengguna terdaftar (Hanya boleh diakses oleh Admin)
   * @returns {Array}
   */
  static async getUsers() {

    const activeUser = StorageManager.getActiveUser();

    if (!activeUser || activeUser.role !== "admin") {
        throw new Error("Akses ditolak.");
    }

    return await CloudUser.getAll();
}

  /**
   * Menyimpan atau memperbarui user (Hanya boleh diakses oleh Admin)
   * @param {Object} newUser 
   * @returns {boolean}
   */
  static async saveUser(newUser) {

    const activeUser = StorageManager.getActiveUser();

    if (!activeUser || activeUser.role !== "admin") {
        throw new Error("Akses ditolak.");
    }

    return await CloudUser.save(newUser);
}

  /**
   * Menghapus user berdasarkan username (Hanya boleh diakses oleh Admin)
   * @param {string} username 
   * @returns {boolean}
   */
  static async deleteUser(username) {

    const activeUser = StorageManager.getActiveUser();

    if (!activeUser || activeUser.role !== "admin") {
        throw new Error("Akses ditolak.");
    }

    if (activeUser.username === username) {
        throw new Error("Tidak boleh menghapus akun sendiri.");
    }

    return await CloudUser.delete(username);
}
}

window.AuthManager = AuthManager;
window.UserManager = UserManager;
