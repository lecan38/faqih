/**
 * TxtParser - Parser file TXT (.txt) untuk membuat template baru secara otomatis
 */
class TxtParser {
  /**
   * Membaca file TXT dan mengekstrak nama file (tanpa ekstensi) serta isinya
   * @param {File} file 
   * @returns {Promise<{title: string, message: string}>}
   */
  static parse(file) {
    return new Promise((resolve, reject) => {
      // Validasi tipe file harus .txt
      if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
        reject(new Error('Format file tidak didukung! Harus berupa file teks (.txt)'));
        return;
      }

      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const content = e.target.result;
          
          if (!content || content.trim() === '') {
            reject(new Error('File teks kosong!'));
            return;
          }

          // Dapatkan nama file tanpa eksensi (.txt) untuk dijadikan Judul
          let fileName = file.name;
          const dotIndex = fileName.lastIndexOf('.');
          if (dotIndex !== -1) {
            fileName = fileName.substring(0, dotIndex);
          }

          resolve({
            title: fileName,
            message: content.trim()
          });
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error('Gagal membaca file TXT.'));
      };

      reader.readAsText(file, 'UTF-8');
    });
  }
}

window.TxtParser = TxtParser;
