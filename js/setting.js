/**
 * SettingManager - Mengelola data backup/restore, ekspor dan reset sistem
 */
class SettingManager {
  /**
   * Membuat file backup data LocalStorage (.json) untuk diunduh
   * @returns {boolean}
   */
  static async backupData() {

    try {

        const contacts = await ContactManager.getContacts();
        const templates = await TemplateManager.getTemplates();
        const history = await HistoryManager.getHistory();

        const backup = {
            contacts,
            templates,
            history,
            created_at: new Date().toISOString(),
            version: "2.0"
        };

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");

        a.href = url;

        a.download = `wa_broadcast_backup_${new Date().toISOString().split("T")[0]}.json`;

        document.body.appendChild(a);

        a.click();

        document.body.removeChild(a);

        URL.revokeObjectURL(url);

        Toast.success("Backup Supabase berhasil dibuat.");

        return true;

    } catch (err) {

        console.error(err);

        Toast.error("Backup gagal.");

        return false;

    }

}

  /**
 * Memulihkan data dari file JSON backup ke Supabase
 * @param {File} file
 * @returns {Promise<boolean>}
 */
static async restoreData(file) {
    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = async (event) => {

            try {

                const data = JSON.parse(event.target.result);

                if (
                    typeof data !== "object" ||
                    !data.contacts ||
                    !data.templates ||
                    !data.history
                ) {
                    throw new Error("File JSON bukan backup yang valid.");
                }

                await CloudContact.clearAll();
                await CloudTemplate.clearAll();
                await CloudHistory.clearAll();

                if (Array.isArray(data.contacts)) {
                    for (const contact of data.contacts) {
                        await ContactManager.addContact(
                            contact.name,
                            contact.number,
                            contact.category
                        );
                    }
                }

                if (Array.isArray(data.templates)) {
                    for (const template of data.templates) {
                        await TemplateManager.addTemplate(
                            template.title,
                            template.category,
                            template.message
                        );
                    }
                }

                if (Array.isArray(data.history)) {
                    for (const item of data.history) {
                        await HistoryManager.addHistory(
                            item.contactName,
                            item.contactNumber,
                            item.templateTitle,
                            item.status
                        );
                    }
                }

                Toast.success("Restore berhasil.");

if (typeof Dashboard !== "undefined" && Dashboard.update) {
    await Dashboard.update();
}

if (typeof App !== "undefined" && App.loadCurrentPage) {
    await App.loadCurrentPage();
}

resolve(true);

            } catch (error) {

                console.error(error);
                Toast.error(error.message || "Restore gagal.");
                reject(error);

            }

        };

        reader.onerror = () => {
            Toast.error("Gagal membaca file backup.");
            reject(new Error("Gagal membaca file."));
        };

        reader.readAsText(file, "UTF-8");

    });
}

  /**
   * Ekspor kontak ke file Excel (.xlsx) menggunakan SheetJS
   * @returns {boolean}
   */
  static async exportContacts() {

    const contacts = await ContactManager.getContacts();
    if (contacts.length === 0) {
      Toast.warning('Tidak ada kontak untuk diekspor!');
      return false;
    }

    try {
      if (typeof window.XLSX === 'undefined') {
        throw new Error('Pustaka SheetJS (XLSX) gagal dimuat!');
      }

      // Persiapkan struktur baris untuk excel
      const excelData = contacts.map(c => ({
        'Nama': c.name,
        'Nomor WhatsApp': c.number,
        'Kategori': c.category
      }));

      // Buat lembar kerja baru
      const worksheet = window.XLSX.utils.json_to_sheet(excelData);
      const workbook = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Kontak Broadcast');

      // Download File Excel
      window.XLSX.writeFile(workbook, `contacts_broadcast_export_${new Date().toISOString().split('T')[0]}.xlsx`);
      Toast.success('Daftar kontak berhasil diekspor ke file Excel!');
      return true;
    } catch (error) {
      console.error(error);
      Toast.error(error.message || 'Gagal mengekspor data ke file Excel.');
      return false;
    }
  }

  /**
   * Melakukan reset data sistem ke kondisi awal
   */
  static async resetSystem() {

    try {

        await CloudContact.clearAll();
        await CloudTemplate.clearAll();
        await CloudHistory.clearAll();

        Toast.success("Sistem berhasil direset.");

    } catch (err) {

        console.error(err);
        Toast.error("Reset gagal.");

    }

} 

} 

window.SettingManager = SettingManager;
