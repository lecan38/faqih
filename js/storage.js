/**
 * StorageManager - Mengelola penyimpanan data di LocalStorage
 * Menggunakan key tunggal: WA_BROADCAST_MANAGER_PRO
 */
class StorageManager {
  static KEY = 'WA_BROADCAST_MANAGER_PRO';

  static getRawData() {
    try {
      const data = localStorage.getItem(this.KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Error membaca LocalStorage:', e);
      return null;
    }
  }

  static saveRawData(data) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Error menulis ke LocalStorage:', e);
      return false;
    }
  }

  static init() {
    let data = this.getRawData();
    const todayStr = new Date().toISOString().split('T')[0];

    const defaultUsers = [
      { username: 'admin', name: 'Administrator', password: 'cikondang84', role: 'admin' },
      { username: 'user', name: 'User Biasa', password: 'user', role: 'user' }
    ];

    if (!data) {
      data = {
        contacts: [],
        templates: [],
        history: [],
        dailyBroadcastCount: 0,
        lastBroadcastDate: todayStr,
        users: defaultUsers
      };
      this.saveRawData(data);
    } else {
      // Pastikan array users ada
      if (!data.users || data.users.length === 0) {
        data.users = defaultUsers;
        this.saveRawData(data);
      } else {
        // Jika admin masih menggunakan password lama 'admin', perbarui menjadi 'cikondang84'
        const adminUser = data.users.find(u => u.username === 'admin');
        if (adminUser && adminUser.password === 'admin') {
          adminUser.password = 'cikondang84';
          this.saveRawData(data);
        }
      }

      // Periksa reset harian otomatis
      if (data.lastBroadcastDate !== todayStr) {
        data.dailyBroadcastCount = 0;
        data.lastBroadcastDate = todayStr;
        this.saveRawData(data);
      }
    }
    return data;
  }

  static getData(key) {
    const data = this.init();
    return data[key] || [];
  }

  static setData(key, val) {
    const data = this.init();
    data[key] = val;
    this.saveRawData(data);
  }

  // --- USER MANAGEMENT HELPER METHODS ---
  static async getUsers() {

    const users = await CloudUser.getAll();

    return users.map(user => ({
        username: user.username,
        name: user.full_name,
        password: user.password,
        role: user.role
    }));

}

  static async saveUser(newUser) {

    return await CloudUser.save(newUser);

}

  static async deleteUser(username) {

    return await CloudUser.delete(username);

}

  static getActiveUser() {

    return Cloud.getActiveUser();

}

  static setActiveUser(user) {

    localStorage.setItem(
        "WA_BROADCAST_ACTIVE_USER",
        JSON.stringify(user)
    );

}

  static clearActiveUser() {
    localStorage.removeItem('WA_BROADCAST_ACTIVE_USER');
    Cloud.logout();
}

  static resetAllData() {
    const todayStr = new Date().toISOString().split('T')[0];
    const defaultUsers = [
      { username: 'admin', name: 'Administrator', password: 'cikondang84', role: 'admin' },
      { username: 'user', name: 'User Biasa', password: 'user', role: 'user' }
    ];
    const emptyData = {
      contacts: [],
      templates: [],
      history: [],
      dailyBroadcastCount: 0,
      lastBroadcastDate: todayStr,
      users: defaultUsers
    };
    this.saveRawData(emptyData);
    return emptyData;
  }
}

window.StorageManager = StorageManager;
