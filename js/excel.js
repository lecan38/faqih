/**
 * ExcelParser - Parser file Excel (.xlsx) dan CSV menggunakan SheetJS
 */
class ExcelParser {
  /**
   * Membaca file excel/csv dan mengekstrak data kontak dengan auto mapping
   * @param {File} file 
   * @returns {Promise<Array<{name: string, number: string, category: string}>>}
   */
  static parse(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          // Menggunakan global XLSX dari CDN yang dimuat di index.html
          if (typeof window.XLSX === 'undefined') {
            reject(new Error('Pustaka SheetJS (XLSX) gagal dimuat! Periksa koneksi internet Anda.'));
            return;
          }
          
          const workbook = window.XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          
          // Mengonversi worksheet ke array of arrays (raw)
          const rows = window.XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          if (rows.length === 0) {
            reject(new Error('File Excel kosong atau tidak terbaca!'));
            return;
          }

          // Cari baris header untuk pemetaan otomatis
          let headerRowIndex = 0;
          let headers = rows[0].map(h => String(h).toLowerCase().trim());
          
          // Jika baris pertama tidak terlihat seperti header, coba cari baris yang berisi kata kunci
          let foundHeader = false;
          for (let i = 0; i < Math.min(rows.length, 5); i++) {
            const tempHeaders = rows[i].map(h => String(h).toLowerCase().trim());
            const hasName = tempHeaders.some(h => h.includes('nama') || h.includes('name'));
            const hasPhone = tempHeaders.some(h => h.includes('nomor') || h.includes('no') || h.includes('phone') || h.includes('wa') || h.includes('telp'));
            
            if (hasName && hasPhone) {
              headerRowIndex = i;
              headers = tempHeaders;
              foundHeader = true;
              break;
            }
          }

          // Tentukan indeks kolom berdasarkan nama kolom (auto-mapping)
          let nameColIndex = 0;
          let numberColIndex = 1;
          let categoryColIndex = 2; // Default jika hanya ada 3 kolom

          if (foundHeader || rows[0].length > 1) {
            // Mapping nama
            const nameIdx = headers.findIndex(h => h.includes('nama') || h.includes('name'));
            if (nameIdx !== -1) nameColIndex = nameIdx;

            // Mapping nomor telepon
            const phoneIdx = headers.findIndex(h => h.includes('nomor') || h.includes('no') || h.includes('phone') || h.includes('wa') || h.includes('telp') || h.includes('contact'));
            if (phoneIdx !== -1) numberColIndex = phoneIdx;

            // Mapping kategori
            const catIdx = headers.findIndex(h => h.includes('kategori') || h.includes('category') || h.includes('grup') || h.includes('group') || h.includes('tag'));
            if (catIdx !== -1) categoryColIndex = catIdx;
          }

          const parsedContacts = [];
          const startIdx = foundHeader ? headerRowIndex + 1 : 1; // Jika tidak ada header, anggap baris 1 adalah data

          for (let i = startIdx; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;

            const name = row[nameColIndex] ? String(row[nameColIndex]).trim() : '';
            const rawNumber = row[numberColIndex] ? String(row[numberColIndex]).trim() : '';
            const category = row[categoryColIndex] ? String(row[categoryColIndex]).trim() : 'Umum';

            // Validasi data minimal (harus ada nama dan nomor HP)
            if (name && rawNumber) {
              parsedContacts.push({
                name,
                number: rawNumber,
                category: category || 'Umum'
              });
            }
          }

          resolve(parsedContacts);
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error('Gagal membaca file Excel.'));
      };

      reader.readAsArrayBuffer(file);
    });
  }
}

window.ExcelParser = ExcelParser;
