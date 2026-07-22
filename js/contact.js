/**
 * ContactManager - Mengelola data kontak, pencarian, filter, dan validasi
 */
class ContactManager {
  static async getContacts() {

    const contacts = await CloudContact.getAll();

    return contacts.map(c => ({
        id: c.id,
        name: c.nama,
        number: c.nomor,
        category: c.kategori,
        createdBy: c.user_id
    }));

}

  static async saveContacts(contacts) {
    return true;
}

  /**
   * Menambahkan kontak baru dengan validasi ketat dan scoping pemilik
   * @param {string} name 
   * @param {string} phone 
   * @param {string} category 
   * @param {string|null} targetUsername
   * @returns {{success: boolean, message: string}}
   */
  static async addContact(name, phone, category, targetUsername = null) {
    if (!name || name.trim() === '') {
      return { success: false, message: 'Nama tidak boleh kosong!' };
    }

    if (!phone || phone.trim() === '') {
      return { success: false, message: 'Nomor WhatsApp tidak boleh kosong!' };
    }

    const formattedNumber = Helper.formatWhatsAppNumber(phone);
    if (!Helper.isValidPhoneNumber(formattedNumber)) {
      return { success: false, message: 'Format nomor WhatsApp tidak valid!' };
    }

    const activeUser = StorageManager.getActiveUser();
    if (!activeUser) {
      return { success: false, message: 'Sesi aktif tidak ditemukan!' };
    }

    // Tentukan owner/pemilik kontak
    let ownerUsername = activeUser.username;
    if (activeUser.role === 'admin' && targetUsername) {
      ownerUsername = targetUsername;
    }

    // Ambil seluruh data mentah untuk validasi nomor duplikat per pemilik (user)
    const allContacts = await this.getContacts();
    const isDuplicate = allContacts.some(c => c.number === formattedNumber && (c.createdBy || 'admin') === ownerUsername);
    if (isDuplicate) {
      return { success: false, message: `Nomor ${formattedNumber} sudah terdaftar sebelumnya untuk user ini!` };
    }

    const newContact = {
      id: Helper.generateId(),
      name: name.trim(),
      number: formattedNumber,
      category: (category && category.trim() !== '') ? category.trim() : 'Umum',
      createdBy: ownerUsername
    };

    const saved = await CloudContact.add(newContact);

if (!saved) {
    return {
        success: false,
        message: "Gagal menyimpan kontak."
    };
}

    return { success: true, message: 'Kontak berhasil ditambahkan!', contact: newContact };
  }

  /**
   * Memperbarui kontak yang ada
   * @param {string} id 
   * @param {string} name 
   * @param {string} phone 
   * @param {string} category 
   * @param {string|null} targetUsername
   * @returns {{success: boolean, message: string}}
   */
  static async updateContact(id, name, phone, category, targetUsername = null) {
    if (!name || name.trim() === '') {
      return { success: false, message: 'Nama tidak boleh kosong!' };
    }

    if (!phone || phone.trim() === '') {
      return { success: false, message: 'Nomor WhatsApp tidak boleh kosong!' };
    }

    const formattedNumber = Helper.formatWhatsAppNumber(phone);
    if (!Helper.isValidPhoneNumber(formattedNumber)) {
      return { success: false, message: 'Format nomor WhatsApp tidak valid!' };
    }

    const activeUser = StorageManager.getActiveUser();
    if (!activeUser) {
      return { success: false, message: 'Sesi aktif tidak ditemukan!' };
    }

    const allContacts = await this.getContacts();
    const contactIndex = allContacts.findIndex(c => c.id === id);

    if (contactIndex === -1) {
      return { success: false, message: 'Kontak tidak ditemukan!' };
    }

    const contactToUpdate = allContacts[contactIndex];

    // Tentukan owner/pemilik kontak
    let ownerUsername = contactToUpdate.createdBy || 'admin';
    if (activeUser.role === 'admin' && targetUsername) {
      ownerUsername = targetUsername;
    }

    // Validasi duplikat dengan mengecualikan kontak yang sedang diedit, khusus untuk pemilik yang sama
    const isDuplicate = allContacts.some(c => c.number === formattedNumber && (c.createdBy || 'admin') === ownerUsername && c.id !== id);
    if (isDuplicate) {
      return { success: false, message: `Nomor ${formattedNumber} sudah digunakan oleh kontak lain milik user ini!` };
    }

    allContacts[contactIndex] = {
      id,
      name: name.trim(),
      number: formattedNumber,
      category: (category && category.trim() !== '') ? category.trim() : 'Umum',
      createdBy: ownerUsername
    };

    const updated = await CloudContact.update(id, allContacts[contactIndex]);

if (!updated) {
    return {
        success: false,
        message: "Gagal memperbarui kontak."
    };
}
    return { success: true, message: 'Kontak berhasil diperbarui!' };
  }

  /**
   * Menghapus kontak berdasarkan ID
   * @param {string} id 
   * @returns {boolean}
   */
  static async deleteContact(id) {
    return await CloudContact.delete(id);
}

  /**
 * Menghapus banyak kontak sekaligus (bulk delete)
 * @param {string[]} ids
 * @returns {number} jumlah terhapus
 */
static async deleteMultipleContacts(ids) {

    if (!ids || ids.length === 0) return 0;

    let deleted = 0;

    for (const id of ids) {
        if (await CloudContact.delete(id)) {
            deleted++;
        }
    }

    return deleted;
}

/**
 * Mencari dan memfilter daftar kontak
 * @param {string} query
 * @param {string} category
 * @param {string} ownerFilter
 * @returns {array}
 */
static async searchAndFilter(query = '', category = '', ownerFilter = '') {

    const contacts = await this.getContacts();

    const searchLower = query.toLowerCase().trim();

    return contacts.filter(contact => {

        const matchQuery =
            !searchLower ||
            contact.name.toLowerCase().includes(searchLower) ||
            contact.number.includes(searchLower);

        const matchCategory =
            !category ||
            contact.category === category;

        const contactOwner = contact.createdBy || '';

        const matchOwner =
            !ownerFilter ||
            contactOwner === ownerFilter;

        return matchQuery && matchCategory && matchOwner;

    });

}

  /**
   * Mendapatkan daftar semua kategori unik dari kontak
   * @returns {string[]}
   */
  static async getAllCategories() {

    const contacts = await this.getContacts();

    const categories = contacts.map(c => c.category || "Umum");

    return [...new Set(categories)].sort();

}
}

window.ContactManager = ContactManager;
