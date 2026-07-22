/**
 * TemplateManager - Mengelola data template pesan, pencarian, dan kategori
 */
class TemplateManager {
  static async getTemplates() {

    const data = await CloudTemplate.getAll();

    return data.map(t => ({
    id: t.id,
    userId: t.user_id,
    isGlobal: t.is_global,
    title: t.judul,
    category: t.kategori,
    message: t.pesan,
    createdAt: t.created_at
}));

}

  static async saveTemplates(templates) {
    return true;
}

  /**
   * Menambahkan template baru
   * @param {string} title 
   * @param {string} category 
   * @param {string} message 
   * @returns {{success: boolean, message: string, template?: object}}
   */
  static async addTemplate(title, category, message, isGlobal = false) {

    if (!title.trim()) {
        return {
            success: false,
            message: "Judul template tidak boleh kosong!"
        };
    }

    if (!message.trim()) {
        return {
            success: false,
            message: "Isi pesan tidak boleh kosong!"
        };
    }

    const ok = await CloudTemplate.add({
    title,
    category,
    message,
    is_global: isGlobal
});

    if (!ok) {
        return {
            success: false,
            message: "Gagal menyimpan template."
        };
    }

    return {
        success: true,
        message: "Template berhasil ditambahkan."
    };

}

  /**
   * Memperbarui template yang ada
   * @param {string} id 
   * @param {string} title 
   * @param {string} category 
   * @param {string} message 
   * @returns {{success: boolean, message: string}}
   */
  static async updateTemplate(id, title, category, message, isGlobal = false) {

    if (!title.trim()) {
        return {
            success: false,
            message: "Judul template tidak boleh kosong!"
        };
    }

    if (!message.trim()) {
        return {
            success: false,
            message: "Isi pesan tidak boleh kosong!"
        };
    }

    const ok = await CloudTemplate.update(id, {
    title,
    category,
    message,
    is_global: isGlobal
});

    return {
        success: ok,
        message: ok
            ? "Template berhasil diperbarui."
            : "Gagal memperbarui template."
    };

}

  /**
   * Menghapus template berdasarkan ID
   * @param {string} id 
   * @returns {boolean}
   */
  static async deleteTemplate(id) {

    return await CloudTemplate.delete(id);

}

  /**
   * Mencari dan memfilter daftar template
   * @param {string} query 
   * @param {string} category 
   * @returns {array}
   */
  static async searchAndFilter(query = '', category = '') {
    const templates = await this.getTemplates();
    const searchLower = query.toLowerCase().trim();

    return templates.filter(template => {
      const matchQuery = !searchLower || 
        template.title.toLowerCase().includes(searchLower) || 
        template.message.toLowerCase().includes(searchLower);

      const matchCategory = !category || 
        template.category === category;

      return matchQuery && matchCategory;
    });
  }

  /**
   * Mendapatkan daftar semua kategori unik dari template
   * @returns {string[]}
   */
  static async getAllCategories() {
    const templates = await this.getTemplates();
    const categories = templates.map(t => t.category || 'Umum');
    return [...new Set(categories)].sort();
  }
}

window.TemplateManager = TemplateManager;
