class AppController {
  constructor() {
    this.currentSection = 'dashboard';
    
    // States for Editing
    this.editingContactId = null;
    this.editingTemplateId = null;
    
    // States for Delete Confirmation
    this.deleteTargetType = null; // 'contact' | 'template' | 'selected-contacts' | 'history' | 'reset' | 'user'
    this.deleteTargetId = null;

    // States for Broadcast Selected
    this.selectedBroadcastContactId = '';
    this.selectedBroadcastTemplateId = '';

    // Initialize application
    this.init();
  }

  init() {
    // 1. Initialize core storage
    StorageManager.init();

    // 2. Initialize Modals & Toasts
    Modal.init();

    // 3. Register Event Listeners
    this.registerNavigationEvents();
    this.registerContactEvents();
    this.registerTemplateEvents();
    this.registerBroadcastEvents();
    this.registerHistoryEvents();
    this.registerSettingsEvents();
    this.registerGlobalEvents();
    this.registerAuthEvents();
    this.registerUserEvents();

    // 4. Check Auth state and draw profile/sidebar details
    this.checkAuth();
  }

  // --- LOADING OVERLAY UTILITIES ---
  showLoading(text = 'Memproses data...') {
    const overlay = document.getElementById('loading-overlay');
    const label = document.getElementById('loading-text');
    if (overlay && label) {
      label.textContent = text;
      overlay.classList.add('show');
    }
  }

  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.remove('show');
    }
  }

  // --- GLOBAL / CORE UI UPDATES ---
  async updateGlobalQuotaUI() {
    const remaining = await BroadcastManager.getRemainingBroadcasts();
    const quotaVal = document.getElementById('quota-remaining-val');
    const badge = document.getElementById('quota-badge');
    
    if (quotaVal) quotaVal.textContent = remaining;
    
    if (badge) {
      if (remaining === 0) {
        badge.classList.add('danger');
      } else {
        badge.classList.remove('danger');
      }
    }

    // Update broadcast tab if it's open
    const warningAlert = document.getElementById('alert-limit-warning');
    const triggerBtn = document.getElementById('btn-trigger-broadcast');
    
    if (warningAlert) {
      warningAlert.style.display = remaining === 0 ? 'flex' : 'none';
    }
    
    if (triggerBtn) {
      if (remaining === 0) {
        triggerBtn.disabled = true;
        triggerBtn.querySelector('span').textContent = 'BATAS BROADCAST TERCAPAI';
      } else if (this.selectedBroadcastContactId && (this.selectedBroadcastTemplateId || document.getElementById('broadcast-custom-message').value.trim() !== '')) {
        triggerBtn.disabled = false;
        triggerBtn.querySelector('span').textContent = 'BUKA WHATSAPP (CHAT)';
      }
    }
  }

  // --- NAVIGATION AND SIDEBAR TABS ---
  registerNavigationEvents() {
    const menuItems = document.querySelectorAll('.sidebar-menu .menu-item');
    const sections = document.querySelectorAll('.page-section');
    const pageTitle = document.getElementById('page-title');
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');

    // Menu Item click handler
    menuItems.forEach(item => {
      item.addEventListener('click', async (e) => {
        Helper.createRipple(e);

        const target = item.getAttribute('data-target');
        
        // Update Active Menu State
        menuItems.forEach(mi => mi.classList.remove('active'));
        item.classList.add('active');

        // Update Active Page Section
        sections.forEach(sec => sec.classList.remove('active'));
        const targetSec = document.getElementById(target);
        if (targetSec) targetSec.classList.add('active');

        // Update Header Title
        if (pageTitle) {
          const rawTitle = item.querySelector('span').textContent;
          pageTitle.textContent = rawTitle;
        }

        this.currentSection = target;

        // Auto Close sidebar on Mobile
        if (sidebar) sidebar.classList.remove('active');
        if (backdrop) backdrop.classList.remove('show');

        // Trigger dynamic page re-renders on view transition
        await this.onSectionOpen(target);
      });
    });

    // Mobile menu toggle
    if (menuToggle && sidebar && backdrop) {
      menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
        backdrop.classList.toggle('show');
      });

      backdrop.addEventListener('click', () => {
        sidebar.classList.remove('active');
        backdrop.classList.remove('show');
      });
    }

    // Nav Link buttons from stats / cards
    document.querySelectorAll('.btn-nav-to').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-target');
        const menuItem = document.querySelector(`.sidebar-menu .menu-item[data-target="${target}"]`);
        if (menuItem) menuItem.click();
      });
    });
  }

  async onSectionOpen(sectionId) {
    await this.updateGlobalQuotaUI();
    if (sectionId === 'dashboard') {
      await this.renderDashboard();
    } else if (sectionId === 'contacts') {
      await this.renderContacts();
    } else if (sectionId === 'templates') {
      await this.renderTemplates();
    } else if (sectionId === 'broadcast') {
      await this.renderBroadcastPanel();
    } else if (sectionId === 'history') {
      await this.renderHistory();
    } else if (sectionId === 'users') {
      await this.renderUsers();
    }
  }

  // --- 1. DASHBOARD CONTROLLER ---
  async renderDashboard() {
    await DashboardManager.renderStats();
    await DashboardManager.renderRecentHistory();
  }

  // --- 2. KONTAK (CONTACTS) CONTROLLER ---
  registerContactEvents() {
    // A. Search and filter
    const searchInput = document.getElementById('contacts-search-input');
    const categorySelect = document.getElementById('contacts-filter-category');
    const ownerFilterSelect = document.getElementById('contacts-filter-owner');

    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderContactsList());
    }
    if (categorySelect) {
      categorySelect.addEventListener('change', () => this.renderContactsList());
    }
    if (ownerFilterSelect) {
      ownerFilterSelect.addEventListener('change', () => this.renderContactsList());
    }

    // B. Checkbox all contacts
    const checkboxAll = document.getElementById('checkbox-all-contacts');
    if (checkboxAll) {
      checkboxAll.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.contact-row-checkbox');
        checkboxes.forEach(cb => cb.checked = e.target.checked);
        this.updateSelectedContactsActionUI();
      });
    }

    // C. Add Contact Button
    const btnAdd = document.getElementById('btn-add-contact');
    if (btnAdd) {
      btnAdd.addEventListener('click', async () => {
        this.editingContactId = null;
        document.getElementById('modal-contact-title').textContent = 'Tambah Kontak Baru';
        document.getElementById('form-contact').reset();
        document.getElementById('contact-form-id').value = '';

        // Reset & setup owner field if admin
        const activeUser = StorageManager.getActiveUser();
        const ownerGroup = document.getElementById('contact-form-owner-group');
        if (ownerGroup) {
          if (activeUser && activeUser.role === 'admin') {
            ownerGroup.style.display = '';
            const ownerSelect = document.getElementById('contact-form-owner');
            if (ownerSelect) {
              ownerSelect.innerHTML = '';
              const users = await UserManager.getUsers();
              users.forEach(u => {
                const opt = document.createElement('option');
                opt.value = u.username;
                opt.textContent = u.name || u.username;
                ownerSelect.appendChild(opt);
              });
              ownerSelect.value = activeUser.username; // default to active user
            }
          } else {
            ownerGroup.style.display = 'none';
          }
        }

        Modal.open('modal-contact');
      });
    }

    // D. Form submit (add/edit)
    const form = document.getElementById('form-contact');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('contact-form-id').value;
        const name = document.getElementById('contact-form-name').value;
        const phone = document.getElementById('contact-form-phone').value;
        const category = document.getElementById('contact-form-category').value;

        const activeUser = StorageManager.getActiveUser();
        let targetUsername = null;
        if (activeUser && activeUser.role === 'admin') {
          targetUsername = document.getElementById('contact-form-owner')?.value || null;
        }

        if (id) {
          // Edit
          const res = await ContactManager.updateContact(id, name, phone, category, targetUsername);
          if (res.success) {
            Toast.success(res.message);
            Modal.close('modal-contact');
            await this.renderContacts();
          } else {
            Toast.error(res.message);
          }
        } else {
          // Add New
          const res = await ContactManager.addContact(name, phone, category, targetUsername);
          if (res.success) {
            Toast.success(res.message);
            Modal.close('modal-contact');
            await this.renderContacts();
          } else {
            Toast.error(res.message);
          }
        }
      });
    }

    // E. Bulk delete selected button
    const btnBulkDelete = document.getElementById('btn-delete-selected-contacts');
    if (btnBulkDelete) {
      btnBulkDelete.addEventListener('click', () => {
        const checked = document.querySelectorAll('.contact-row-checkbox:checked');
        if (checked.length === 0) {
          Toast.warning('Pilih minimal satu kontak!');
          return;
        }

        this.deleteTargetType = 'selected-contacts';
        document.getElementById('modal-confirm-delete-text').textContent = `Apakah Anda yakin ingin menghapus ${checked.length} kontak terpilih sekaligus? Tindakan ini permanen.`;
        Modal.open('modal-confirm-delete');
      });
    }

    // F. Excel / CSV File Import Listener
    const btnImport = document.getElementById('btn-import-excel');
    if (btnImport) {
      btnImport.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const activeUser = StorageManager.getActiveUser();
        if (activeUser && activeUser.role === 'admin') {
          // Admin must select target user for import
          this.tempImportFile = file;

          const importSelect = document.getElementById('import-owner-select');
          if (importSelect) {
            importSelect.innerHTML = '';
            const users = await UserManager.getUsers();
            users.forEach(u => {
              const opt = document.createElement('option');
              opt.value = u.username;
              opt.textContent = u.name || u.username;
              importSelect.appendChild(opt);
            });
            importSelect.value = activeUser.username; // default
          }

          Modal.open('modal-import-owner');
        } else {
          // Regular user imports directly
          await this.executeExcelImport(file, null);
        }
      });
    }

    // G. Confirm Import Owner button click listener (Admin Only)
    const btnConfirmImportOwner = document.getElementById('btn-confirm-import-owner');
    if (btnConfirmImportOwner) {
      btnConfirmImportOwner.addEventListener('click', async () => {
        const targetUsername = document.getElementById('import-owner-select')?.value;
        if (!targetUsername) {
          Toast.warning('Pilih user terlebih dahulu!');
          return;
        }

        if (this.tempImportFile) {
          const file = this.tempImportFile;
          Modal.close('modal-import-owner');
          await this.executeExcelImport(file, targetUsername);
        } else {
          Toast.error('File impor tidak ditemukan!');
          Modal.close('modal-import-owner');
        }
      });
    }
  }

  /**
   * Melakukan eksekusi impor data kontak dari Excel/CSV ke dalam sistem
   * @param {File} file 
   * @param {string|null} targetUsername 
   */
  async executeExcelImport(file, targetUsername) {
    this.showLoading('Membaca data Excel/CSV...');
    try {
      const parsed = await ExcelParser.parse(file);
      
      if (parsed.length === 0) {
        Toast.warning('Tidak ada kontak valid yang ditemukan dalam file!');
        return;
      }

      let addedCount = 0;
      let duplicateCount = 0;

      for (const contact of parsed) {

    const res = await ContactManager.addContact(
        contact.name,
        contact.number,
        contact.category,
        targetUsername
    );

    if (res.success) {
        addedCount++;
    } else {
        duplicateCount++;
    }
}

      const userLabel = targetUsername ? ` untuk user "${targetUsername}"` : '';
      Toast.success(`Berhasil mengimpor ${addedCount} kontak${userLabel}! (${duplicateCount} duplikat diabaikan)`);
      await this.renderContacts();
    } catch (error) {
      console.error(error);
      Toast.error(error.message || 'Gagal membaca atau memproses file Excel!');
    } finally {
      this.hideLoading();
      const btnImport = document.getElementById('btn-import-excel');
      if (btnImport) btnImport.value = ''; // reset file input
      this.tempImportFile = null;
    }
  }

  async renderContacts() {

    await this.populateContactsCategoryDropdowns();

    await this.populateContactsOwnerDropdown();

    await this.renderContactsList();

}

  async populateContactsCategoryDropdowns() {
    const categories = await ContactManager.getAllCategories();
    const filterSelect = document.getElementById('contacts-filter-category');
    
    if (filterSelect) {
      // Simpan nilai lama
      const oldVal = filterSelect.value;
      
      filterSelect.innerHTML = '<option value="">Semua Kategori</option>';
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterSelect.appendChild(opt);
      });

      // Restore old value
      filterSelect.value = oldVal;
    }
  }

  async populateContactsOwnerDropdown() {
    const ownerSelect = document.getElementById('contacts-filter-owner');
    if (!ownerSelect) return;

    const activeUser = StorageManager.getActiveUser();
    if (activeUser && activeUser.role === 'admin') {
      ownerSelect.style.display = '';
      
      const oldVal = ownerSelect.value;
      ownerSelect.innerHTML = '<option value="">Semua Pemilik</option>';
      
      const users = await UserManager.getUsers();
      users.forEach(user => {
        const opt = document.createElement('option');
        opt.value = user.username;
        opt.textContent = user.name || user.username;
        ownerSelect.appendChild(opt);
      });
      
      ownerSelect.value = oldVal;
    } else {
      ownerSelect.style.display = 'none';
      ownerSelect.value = '';
    }
  }

  async renderContactsList() {
    const query = document.getElementById('contacts-search-input')?.value || '';
    const category = document.getElementById('contacts-filter-category')?.value || '';
    const ownerFilter = document.getElementById('contacts-filter-owner')?.value || '';
    const listBody = document.getElementById('contacts-list');
    
    if (!listBody) return;

    listBody.innerHTML = '';
    const filtered = await ContactManager.searchAndFilter(
    query,
    category,
    ownerFilter
);

    // Reset check all
    const checkAll = document.getElementById('checkbox-all-contacts');
    if (checkAll) checkAll.checked = false;
    this.updateSelectedContactsActionUI();

    const activeUser = StorageManager.getActiveUser();
    const isAdmin = activeUser && activeUser.role === 'admin';

    // Show/hide owner column header
    const thOwner = document.getElementById('th-contact-owner');
    if (thOwner) {
      thOwner.style.display = isAdmin ? '' : 'none';
    }

    if (filtered.length === 0) {
      const colSpan = isAdmin ? 6 : 5;
      listBody.innerHTML = `
        <tr>
          <td colspan="${colSpan}" style="text-align: center; padding: 48px; color: var(--text-secondary);">
            <div class="empty-state" style="padding: 0;">
              <div class="empty-state-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              </div>
              <h3>Kontak Tidak Ditemukan</h3>
              <p>Belum ada daftar kontak yang tersimpan, atau tidak cocok dengan filter pencarian Anda.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    filtered.forEach(contact => {
      const tr = document.createElement('tr');
      
      tr.innerHTML = `
        <td class="td-checkbox">
          <input type="checkbox" class="custom-checkbox contact-row-checkbox" data-id="${contact.id}" />
        </td>
        <td style="font-weight: 600;">${contact.name}</td>
        <td style="font-family: var(--font-mono); font-size: 0.85rem;">${contact.number}</td>
        <td><span class="badge badge-default">${contact.category}</span></td>
        ${isAdmin ? `<td><span class="badge badge-default" style="background: var(--bg-secondary); border-color: var(--border); color: var(--text-primary); font-family: var(--font-mono); font-size: 0.75rem;">${contact.createdBy || 'admin'}</span></td>` : ''}
        <td>
          <div class="actions-cell">
            <button class="btn-icon edit-contact-btn" data-id="${contact.id}" title="Edit Kontak">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
            <button class="btn-icon delete delete-contact-btn" data-id="${contact.id}" title="Hapus Kontak">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </td>
      `;
      
      // Register events directly for table row actions
      tr.querySelector('.contact-row-checkbox').addEventListener('change', () => {
        this.updateSelectedContactsActionUI();
      });

      tr.querySelector('.edit-contact-btn').addEventListener('click', async () => {
        this.editingContactId = contact.id;
        document.getElementById('modal-contact-title').textContent = 'Edit Informasi Kontak';
        document.getElementById('contact-form-id').value = contact.id;
        document.getElementById('contact-form-name').value = contact.name;
        document.getElementById('contact-form-phone').value = contact.number;
        document.getElementById('contact-form-category').value = contact.category;

        // Set owner field if admin
        const ownerGroup = document.getElementById('contact-form-owner-group');
        if (ownerGroup) {
          if (activeUser && activeUser.role === 'admin') {
            ownerGroup.style.display = '';
            const ownerSelect = document.getElementById('contact-form-owner');
            if (ownerSelect) {
              ownerSelect.innerHTML = '';
              const users = await UserManager.getUsers();
              users.forEach(u => {
                const opt = document.createElement('option');
                opt.value = u.username;
                opt.textContent = u.name || u.username;
                ownerSelect.appendChild(opt);
              });
              ownerSelect.value = contact.createdBy || 'admin';
            }
          } else {
            ownerGroup.style.display = 'none';
          }
        }

        Modal.open('modal-contact');
      });

      tr.querySelector('.delete-contact-btn').addEventListener('click', () => {
        this.deleteTargetType = 'contact';
        this.deleteTargetId = contact.id;
        document.getElementById('modal-confirm-delete-text').textContent = `Apakah Anda yakin ingin menghapus kontak "${contact.name}" (${contact.number}) dari daftar?`;
        Modal.open('modal-confirm-delete');
      });

      listBody.appendChild(tr);
    });
  }

  updateSelectedContactsActionUI() {
    const checked = document.querySelectorAll('.contact-row-checkbox:checked');
    const deleteBtn = document.getElementById('btn-delete-selected-contacts');
    const selectedCountSpan = document.getElementById('delete-selected-count');

    if (deleteBtn && selectedCountSpan) {
      if (checked.length > 0) {
        selectedCountSpan.textContent = checked.length;
        deleteBtn.style.display = 'inline-flex';
      } else {
        deleteBtn.style.display = 'none';
      }
    }
  }

  // --- 3. TEMPLATE CONTROLLER ---
  registerTemplateEvents() {
    const searchInput = document.getElementById('templates-search-input');
    const categorySelect = document.getElementById('templates-filter-category');

    if (searchInput) {
      searchInput.addEventListener('input', async () => {
    await this.renderTemplatesList();
});
    }
    if (categorySelect) {
      categorySelect.addEventListener('change', async () => {
    await this.renderTemplatesList();
});
    }

    // A. Add Template Button Click
    const btnAdd = document.getElementById('btn-add-template');
    if (btnAdd) {
      btnAdd.addEventListener('click', () => {
        this.editingTemplateId = null;
document.getElementById('modal-template-title').textContent = 'Tambah Template Baru';
document.getElementById('form-template').reset();
document.getElementById('template-form-id').value = '';

// Tambahkan di sini
const activeUser = StorageManager.getActiveUser();

const globalContainer = document.getElementById("template-global-container");
const globalCheckbox = document.getElementById("template-form-global");

if (activeUser && activeUser.role === "admin") {
    globalContainer.style.display = "";
} else {
    globalContainer.style.display = "none";
}

globalCheckbox.checked = false;

Modal.open('modal-template');
      });
    }

    // B. Form submit handler
    const form = document.getElementById('form-template');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('template-form-id').value;
        const title = document.getElementById('template-form-title').value;
const category = document.getElementById('template-form-category').value;
const message = document.getElementById('template-form-message').value;

const isGlobal =
    document.getElementById("template-form-global")?.checked || false;
        if (id) {
          // Edit
          const res = await TemplateManager.updateTemplate(
    id,
    title,
    category,
    message,
    isGlobal
);
          if (res.success) {
            Toast.success(res.message);
            Modal.close('modal-template');
            await this.renderTemplates();
          } else {
            Toast.error(res.message);
          }
        } else {
          // Add New
          const res = await TemplateManager.addTemplate(
    title,
    category,
    message,
    isGlobal
);
          if (res.success) {
            Toast.success(res.message);
            Modal.close('modal-template');
            await this.renderTemplates();
          } else {
            Toast.error(res.message);
          }
        }
      });
    }

    // C. TXT File Import Listener
    const btnImport = document.getElementById('btn-import-txt');
    if (btnImport) {
      btnImport.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        this.showLoading('Membaca isi file TXT...');
        try {
          const parsed = await TxtParser.parse(file);
          
          const res = await TemplateManager.addTemplate(
    parsed.title,
    'Impor TXT',
    parsed.message
);
          
          if (res.success) {
            Toast.success(`Berhasil mengimpor template baru: "${parsed.title}"`);
            await this.renderTemplates();
          } else {
            Toast.error(res.message);
          }
        } catch (error) {
          console.error(error);
          Toast.error(error.message || 'Gagal membaca file TXT!');
        } finally {
          this.hideLoading();
          btnImport.value = ''; // Reset input
        }
      });
    }
  }

  async renderTemplates() {
    await this.populateTemplatesCategoryDropdowns();
    await this.renderTemplatesList();
}

  async populateTemplatesCategoryDropdowns() {
    const categories = await TemplateManager.getAllCategories();
    const filterSelect = document.getElementById('templates-filter-category');
    
    if (filterSelect) {
      const oldVal = filterSelect.value;
      filterSelect.innerHTML = '<option value="">Semua Kategori</option>';
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterSelect.appendChild(opt);
      });
      filterSelect.value = oldVal;
    }
  }

  async renderTemplatesList() {
    const query = document.getElementById('templates-search-input')?.value || '';
    const category = document.getElementById('templates-filter-category')?.value || '';
    const listBody = document.getElementById('templates-list');

    if (!listBody) return;

    listBody.innerHTML = '';
    const filtered = await TemplateManager.searchAndFilter(
    query,
    category
);
const activeUser = StorageManager.getActiveUser();
const isAdmin = activeUser && activeUser.role === "admin";

    if (filtered.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 48px; color: var(--text-secondary);">
            <div class="empty-state" style="padding: 0;">
              <div class="empty-state-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <h3>Template Tidak Ditemukan</h3>
              <p>Belum ada template pesan yang tersimpan, atau tidak cocok dengan filter pencarian Anda.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    filtered.forEach(template => {

      console.log("TEMPLATE:", template);

    const tr = document.createElement('tr');

    let shortMessage = template.message;
    if (shortMessage.length > 80) {
        shortMessage = shortMessage.substring(0, 80) + "...";
    }

    const formattedDate = Helper.formatDate(template.createdAt || new Date());

    tr.innerHTML = `
        <td style="font-weight:600;">${template.title}</td>
        <td><span class="badge badge-default">${template.category}</span></td>
        <td style="color:var(--text-secondary);font-size:0.85rem;">${formattedDate}</td>
        <td style="font-size:0.825rem;color:var(--text-secondary);max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            ${shortMessage}
        </td>
        <td>
            <div class="actions-cell">
                <button class="btn-icon view-template-btn" title="Lihat Template">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <path d="M12 16v-4"/>
                        <path d="M12 8h.01"/>
                    </svg>
                </button>

                <button class="btn-icon edit-template-btn" title="Edit Template">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 20h9"/>
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                    </svg>
                </button>

                <button class="btn-icon delete delete-template-btn" title="Hapus Template">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        </td>
    `;

    // Hilangkan tombol edit & hapus untuk template global jika login sebagai user
    if (!isAdmin && template.isGlobal) {
        tr.querySelector(".edit-template-btn")?.remove();
        tr.querySelector(".delete-template-btn")?.remove();
    }

    // View
    tr.querySelector(".view-template-btn").addEventListener("click", () => {
        document.getElementById("modal-preview-title").textContent = template.title;
        document.getElementById("modal-preview-category").textContent = template.category;
        document.getElementById("modal-preview-body").textContent = template.message;
        Modal.open("modal-preview-template");
    });

    // Edit
const editBtn = tr.querySelector(".edit-template-btn");
if (editBtn) {
    editBtn.addEventListener("click", () => {

        this.editingTemplateId = template.id;

        document.getElementById("modal-template-title").textContent = "Edit Template Pesan";
        document.getElementById("template-form-id").value = template.id;
        document.getElementById("template-form-title").value = template.title;
        document.getElementById("template-form-category").value = template.category;
        document.getElementById("template-form-message").value = template.message;

        const activeUser = StorageManager.getActiveUser();

        const globalContainer = document.getElementById("template-global-container");
        const globalCheckbox = document.getElementById("template-form-global");

        if (activeUser && activeUser.role === "admin") {
            globalContainer.style.display = "";
        } else {
            globalContainer.style.display = "none";
        }

        globalCheckbox.checked = !!template.isGlobal;

        Modal.open("modal-template");
    });
}

    // Delete
    const deleteBtn = tr.querySelector(".delete-template-btn");
    if (deleteBtn) {
        deleteBtn.addEventListener("click", () => {
            this.deleteTargetType = "template";
            this.deleteTargetId = template.id;
            document.getElementById("modal-confirm-delete-text").textContent =
                `Apakah Anda yakin ingin menghapus template pesan "${template.title}"?`;
            Modal.open("modal-confirm-delete");
        });
    }

    listBody.appendChild(tr);

});
}


  // --- 4. SIAPKAN BROADCAST CONTROLLER ---
  registerBroadcastEvents() {
    // Selection Listeners
    const contactSelect = document.getElementById('broadcast-contact-select');
    if (contactSelect) {
      contactSelect.addEventListener('change', async (e) => {
    this.selectedBroadcastContactId = e.target.value;
    await this.updateBroadcastPreview();
});
    }

    // Link input listener (Step 3)
    const linkInput = document.getElementById('broadcast-link-input');
    if (linkInput) {
      linkInput.addEventListener('input', async () => {
    await this.updateBroadcastPreview(false);
});
    }

    // Message edit custom text field listener
    const customMsgField = document.getElementById('broadcast-custom-message');
    if (customMsgField) {
      customMsgField.addEventListener('input', async () => {
    await this.updateBroadcastPreview(true);
});
    }

    // Trigger WhatsApp Click
    const btnTrigger = document.getElementById('btn-trigger-broadcast');
    if (btnTrigger) {
      btnTrigger.addEventListener('click', async () => {
        const contacts = await ContactManager.getContacts();

const contact = contacts.find(
    c => c.id === this.selectedBroadcastContactId
);
        const templates = await TemplateManager.getTemplates();

const template = templates.find(
    t => t.id === this.selectedBroadcastTemplateId
);
        const customMessage = document.getElementById('broadcast-custom-message').value;
        const linkValue = document.getElementById('broadcast-link-input')?.value || '';

        if (!contact) {
          Toast.error('Pilih kontak terlebih dahulu!');
          return;
        }

        const res = await BroadcastManager.sendBroadcast(
    contact,
    template,
    customMessage,
    linkValue
);
        
        if (res.success) {
          Toast.success(res.message);
          
          // Refresh quota badge & dashboard
          await this.updateGlobalQuotaUI();
          await this.renderDashboard();

          // Reset selection
          if (contactSelect) contactSelect.value = '';
          this.selectedBroadcastContactId = '';
          this.selectedBroadcastTemplateId = '';
          
          const customMsgArea = document.getElementById('broadcast-custom-message');
          if (customMsgArea) customMsgArea.value = '';

          // Reset template grid highlighting
          document.querySelectorAll('.template-select-card').forEach(c => c.classList.remove('selected'));

          await this.updateBroadcastPreview();
        } else {
          Toast.error(res.message);
        }
      });
    }
  }

  async renderBroadcastPanel() {
    // 1. Populate Contacts Dropdown Selection
    const contactSelect = document.getElementById('broadcast-contact-select');
    if (contactSelect) {
      const oldVal = contactSelect.value;
      contactSelect.innerHTML = '<option value="">-- Pilih Kontak --</option>';
      
      const contacts = await ContactManager.getContacts();
      contacts.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.name} (${c.number})`;
        contactSelect.appendChild(opt);
      });
      contactSelect.value = oldVal;
    }

    // 2. Render templates cards selection grid
    const grid = document.getElementById('broadcast-template-grid');
    if (grid) {
      grid.innerHTML = '';
      const templates = await TemplateManager.getTemplates();

      if (templates.length === 0) {
        grid.innerHTML = `
          <div style="grid-column: 1/-1; text-align: center; padding: 24px; color: var(--text-secondary); border: 2px dashed var(--border); border-radius: var(--radius-md);">
            Belum ada template. Silakan buat template terlebih dahulu di menu <b>Template</b>.
          </div>
        `;
      } else {
        templates.forEach(t => {
          const div = document.createElement('div');
          div.className = `template-select-card ${this.selectedBroadcastTemplateId === t.id ? 'selected' : ''}`;
          div.setAttribute('data-id', t.id);

          div.innerHTML = `
            <h4>${t.title}</h4>
            <span class="badge badge-default" style="margin-top: 4px; display: inline-block;">${t.category}</span>
            <p style="margin-top: 8px; font-size: 0.775rem; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${t.message}</p>
          `;

          div.addEventListener('click', async (e) => {
            Helper.createRipple(e);

            // Toggle select class
            document.querySelectorAll('.template-select-card').forEach(c => c.classList.remove('selected'));
            
            if (this.selectedBroadcastTemplateId === t.id) {
              // Deselect
              this.selectedBroadcastTemplateId = '';
            } else {
              // Select
              this.selectedBroadcastTemplateId = t.id;
              div.classList.add('selected');
            }

            await this.updateBroadcastPreview();
          });

          grid.appendChild(div);
        });
      }
    }

    // Initialize/Refresh preview text
    await this.updateBroadcastPreview();
  }

  /**
   * Mengupdate pratinjau balon obrolan & input kustom secara langsung
   * @param {boolean} preserveCustomTypedText 
   */
  async updateBroadcastPreview(preserveCustomTypedText = false) {
    const contacts = await ContactManager.getContacts();

const contact = contacts.find(
    c => c.id === this.selectedBroadcastContactId
);
    const templates = await TemplateManager.getTemplates();

const template = templates.find(
    t => t.id === this.selectedBroadcastTemplateId
);

    const rName = document.getElementById('preview-recipient-name');
    const rPhone = document.getElementById('preview-recipient-phone');
    const previewBubble = document.getElementById('preview-bubble-text');
    const customMsgTextarea = document.getElementById('broadcast-custom-message');
    const triggerBtn = document.getElementById('btn-trigger-broadcast');
    const linkValue = document.getElementById('broadcast-link-input')?.value || '';

    // 1. Update Name and Number headers in preview
    if (contact) {
      if (rName) rName.textContent = contact.name;
      if (rPhone) rPhone.textContent = contact.number;
    } else {
      if (rName) rName.textContent = '(Belum dipilih)';
      if (rPhone) rPhone.textContent = '-';
    }

    // 2. Generate parsed text
    let parsedMessageText = '';
    
    if (contact && template) {
      let rawMsg = template.message;
      parsedMessageText = Helper.parseTemplate(rawMsg, contact);
      if (linkValue) {
        parsedMessageText = parsedMessageText.replace(/\[Link Anda\]/gi, linkValue);
      }
    } else if (contact && !template) {
      parsedMessageText = '(Kontak telah dipilih. Silakan ketik pesan kustom di area kustomisasi pesan atau pilih template di sebelah kiri...)';
    } else {
      parsedMessageText = 'Silakan pilih kontak dan template di sebelah kiri untuk melihat pratinjau isi pesan WhatsApp di sini...';
    }

    // 3. Update Textarea and active state
    if (customMsgTextarea) {
      if (!preserveCustomTypedText) {
        customMsgTextarea.value = (contact && template) ? parsedMessageText : '';
      }
      
      const customTyped = customMsgTextarea.value.trim();
      if (customTyped !== '') {
        parsedMessageText = customTyped;
        if (linkValue) {
          parsedMessageText = parsedMessageText.replace(/\[Link Anda\]/gi, linkValue);
        }
      }
    }

    // 4. Update Preview Chat Bubble HTML text
    if (previewBubble) {
      previewBubble.innerHTML = parsedMessageText.replace(/\n/g, '<br>') + `<div class="chat-bubble-time">${Helper.formatTime(new Date()).substring(0, 5)}</div>`;
    }

    // 5. Update Trigger Button Disabled status
    if (triggerBtn) {
      const remainingQuota = await BroadcastManager.getRemainingBroadcasts();
      if (remainingQuota === 0) {
        triggerBtn.disabled = true;
        triggerBtn.querySelector('span').textContent = 'BATAS BROADCAST TERCAPAI';
      } else if (contact && (template || (customMsgTextarea && customMsgTextarea.value.trim() !== ''))) {
        triggerBtn.disabled = false;
        triggerBtn.querySelector('span').textContent = 'BUKA WHATSAPP (CHAT)';
      } else {
        triggerBtn.disabled = true;
        triggerBtn.querySelector('span').textContent = 'SIAPKAN BROADCAST';
      }
    }
  }

  // --- 5. RIWAYAT (HISTORY) CONTROLLER ---
  registerHistoryEvents() {
    // A. Search
    const searchInput = document.getElementById('history-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', async () => {
    await this.renderHistoryList();
});
    }

    // B. Clear History Button
    const btnClear = document.getElementById('btn-clear-history');
    if (btnClear) {
      btnClear.addEventListener('click', async () => {
        const history = await HistoryManager.getHistory();

if (history.length === 0) {
          Toast.warning('Riwayat memang sudah kosong!');
          return;
        }

        this.deleteTargetType = 'history';
        document.getElementById('modal-confirm-delete-text').textContent = 'Apakah Anda yakin ingin mengosongkan semua riwayat pengiriman broadcast? Catatan lama Anda akan terhapus selamanya.';
        Modal.open('modal-confirm-delete');
      });
    }
  }

  async renderHistory() {
    await this.renderHistoryList();
  }

  async renderHistoryList() {
    const query = document.getElementById('history-search-input')?.value || '';
    const listBody = document.getElementById('history-list');

    if (!listBody) return;

    listBody.innerHTML = '';
    const history = await HistoryManager.getHistory();
    const searchLower = query.toLowerCase().trim();

    const filtered = history.filter(log => {
      return !searchLower ||
        log.contactName.toLowerCase().includes(searchLower) ||
        log.contactNumber.includes(searchLower) ||
        log.templateTitle.toLowerCase().includes(searchLower);
    });

    if (filtered.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 48px; color: var(--text-secondary);">
            <div class="empty-state" style="padding: 0;">
              <div class="empty-state-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>
              </div>
              <h3>Riwayat Kosong</h3>
              <p>Belum ada log pengiriman yang tercatat di sistem saat ini.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    filtered.forEach(log => {
      const statusBadge = log.status === 'Berhasil dibuka' 
        ? `<span class="badge badge-success">${log.status}</span>`
        : `<span class="badge badge-danger">${log.status}</span>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight: 500;">${log.date}</td>
        <td style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-secondary);">${log.time}</td>
        <td style="font-weight: 600;">${log.contactName}</td>
        <td style="font-family: var(--font-mono); font-size: 0.85rem;">${log.contactNumber}</td>
        <td><span class="badge badge-default">${log.templateTitle}</span></td>
        <td>${statusBadge}</td>
      `;
      listBody.appendChild(tr);
    });
  }

  // --- 6. PENGATURAN (SETTINGS) CONTROLLER ---
  registerSettingsEvents() {
    // A. Backup LocalStorage JSON Data
    const btnBackup = document.getElementById('btn-backup-data');
    if (btnBackup) {
      btnBackup.addEventListener('click', () => {
        this.showLoading('Menyiapkan file backup JSON...');
        try {
          SettingManager.backupData();
        } finally {
          this.hideLoading();
        }
      });
    }

    // B. Restore Backup JSON Data
    const btnRestore = document.getElementById('btn-restore-data');
    if (btnRestore) {
      btnRestore.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        this.showLoading('Memulihkan data LocalStorage...');
        try {
          const ok = await SettingManager.restoreData(file);
          if (ok) {
            // Refresh all pages
            await this.updateGlobalQuotaUI();
            await this.renderDashboard();
            await this.renderContacts();
            await this.renderTemplates();
            await this.renderBroadcastPanel();
            await this.renderHistory();
          }
        } catch (error) {
          console.error(error);
        } finally {
          this.hideLoading();
          btnRestore.value = ''; // Reset
        }
      });
    }

    // C. Export Contacts to Excel (.xlsx) using SheetJS
    const btnExportExcel = document.getElementById('btn-export-contacts');
    if (btnExportExcel) {
      btnExportExcel.addEventListener('click', () => {
        this.showLoading('Mengekspor daftar kontak ke Excel...');
        try {
          SettingManager.exportContacts();
        } finally {
          this.hideLoading();
        }
      });
    }

    // D. Reset System Data completely Button Click
    const btnResetSystem = document.getElementById('btn-reset-system');
    if (btnResetSystem) {
      btnResetSystem.addEventListener('click', () => {
        this.deleteTargetType = 'reset';
        document.getElementById('modal-confirm-delete-text').textContent = 'Peringatan keras! Tindakan ini akan menghapus seluruh data kontak, seluruh template pesan, seluruh riwayat, dan merestart seluruh kuota harian kembali ke 0. Lanjutkan?';
        Modal.open('modal-confirm-delete');
      });
    }
  }

  // --- GLOBAL EVENTS (CONFIRM DELETE, RIPPLE AND AUTO CHECKS) ---
  registerGlobalEvents() {
    // Confirm delete submit button
    const btnConfirmDelete = document.getElementById('btn-confirm-delete-submit');
    if (btnConfirmDelete) {
      btnConfirmDelete.addEventListener('click', async () => {
        if (this.deleteTargetType === 'contact') {
          const success = await ContactManager.deleteContact(this.deleteTargetId);
          if (success) {
            Toast.success('Kontak berhasil dihapus!');
            await this.renderContacts();
            await this.renderDashboard();
          } else {
            Toast.error('Gagal menghapus kontak.');
          }
        } 
        else if (this.deleteTargetType === 'template') {
          const success = await TemplateManager.deleteTemplate(this.deleteTargetId);
          if (success) {
            Toast.success('Template berhasil dihapus!');
            await this.renderTemplates();
            await this.renderDashboard();
          } else {
            Toast.error('Gagal menghapus template.');
          }
        } 
        else if (this.deleteTargetType === 'selected-contacts') {
          const checked = document.querySelectorAll('.contact-row-checkbox:checked');
          const ids = Array.from(checked).map(cb => cb.getAttribute('data-id'));
          const deletedCount = await ContactManager.deleteMultipleContacts(ids);
          
          if (deletedCount > 0) {
            Toast.success(`Berhasil menghapus ${deletedCount} kontak secara massal!`);
            await this.renderContacts();
            await this.renderDashboard();
          } else {
            Toast.error('Gagal menghapus kontak secara massal.');
          }
        }
        else if (this.deleteTargetType === 'history') {
          await HistoryManager.clearHistory();
          Toast.success('Seluruh riwayat broadcast berhasil dikosongkan!');
          await this.renderHistory();
          await this.renderDashboard();
        }
        else if (this.deleteTargetType === 'reset') {
          SettingManager.resetSystem();
          
          // Reset states and refresh
          this.editingContactId = null;
          this.editingTemplateId = null;
          this.selectedBroadcastContactId = '';
          this.selectedBroadcastTemplateId = '';
          
          await this.updateGlobalQuotaUI();
          await this.renderDashboard();
          await this.renderContacts();
          await this.renderTemplates();
          await this.renderBroadcastPanel();
          await this.renderHistory();
          // Nav to dashboard
          const dashMenu = document.querySelector('.sidebar-menu .menu-item[data-target="dashboard"]');
          if (dashMenu) dashMenu.click();
        }
        else if (this.deleteTargetType === 'user') {
    try {
        await UserManager.deleteUser(this.deleteTargetId);
            Toast.success('User berhasil dihapus.');
            await this.renderUsers();
          } catch (err) {
            Toast.error(err.message);
          }
        }

        // Close delete confirmation modal
        Modal.close('modal-confirm-delete');
        this.deleteTargetType = null;
        this.deleteTargetId = null;
      });
    }

    // Apply ripple effect dynamically to all standard button classes
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn');
      if (btn) {
        Helper.createRipple(e);
      }
    });

    // Auto format input phone number in forms when user finishes typing
    const formPhoneInput = document.getElementById('contact-form-phone');
    if (formPhoneInput) {
      formPhoneInput.addEventListener('blur', () => {
        const val = formPhoneInput.value;
        if (val) {
          formPhoneInput.value = Helper.formatWhatsAppNumber(val);
        }
      });
    }
  }

  // --- AUTHENTICATION & LOGIN WORKFLOWS ---
  async checkAuth() {
    const activeUser = StorageManager.getActiveUser();
    
    if (activeUser) {
      // Update sidebar profile
      const avatarEl = document.getElementById('user-avatar-initial');
      const nameEl = document.getElementById('user-display-name');
      const roleEl = document.getElementById('user-display-role');
      
      if (avatarEl) avatarEl.textContent = activeUser.name ? activeUser.name.charAt(0).toUpperCase() : activeUser.username.charAt(0).toUpperCase();
      if (nameEl) nameEl.textContent = activeUser.name || activeUser.username;
      if (roleEl) roleEl.textContent = activeUser.role === 'admin' ? 'Administrator' : 'User Biasa';
      
      // Control "Kelola User" sidebar menu item visibility
      const menuUsers = document.getElementById('menu-item-users');
      if (menuUsers) {
        if (activeUser.role === 'admin') {
          menuUsers.style.display = 'block';
        } else {
          menuUsers.style.display = 'none';
          // If the current section is 'users' but user is not admin, redirect to dashboard
          if (this.currentSection === 'users') {
            const dashboardMenu = document.querySelector('.sidebar-menu .menu-item[data-target="dashboard"]');
            if (dashboardMenu) dashboardMenu.click();
          }
        }
      }
      
      // Render components
      await this.updateGlobalQuotaUI();
      await this.renderDashboard();
      await this.renderContacts();
      await this.renderTemplates();
      await this.renderBroadcastPanel();
      await this.renderHistory();
      if (activeUser.role === 'admin') {
        await this.renderUsers();
      }
    } else {
      window.location.replace('login.html');
    }
  }

  registerAuthEvents() {
    // Logout button
    AuthManager.initLogoutEvents();
  }

  // --- USER MANAGEMENT CONTROLLER ---
  registerUserEvents() {
    // Open Add User Modal
    const btnAddUser = document.getElementById('btn-add-user');
    if (btnAddUser) {
      btnAddUser.addEventListener('click', (e) => {
        Helper.createRipple(e);
        document.getElementById('modal-user-title').textContent = 'Tambah User Baru';
        document.getElementById('form-user').reset();
        
        // Ensure username input is enabled (since it's a new user creation)
        const usernameInput = document.getElementById('user-form-username');
        if (usernameInput) usernameInput.disabled = false;
        
        Modal.open('modal-user');
      });
    }

    // Form submit (Add/Edit)
    const formUser = document.getElementById('form-user');
    if (formUser) {
      formUser.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('user-form-username').value.trim();
        const name = document.getElementById('user-form-name').value.trim();
        const password = document.getElementById('user-form-password').value;
        const role = document.getElementById('user-form-role').value;
        
        if (!username || !name || !password || !role) {
          Toast.error('Semua field wajib diisi.');
          return;
        }

        const newUser = { username, name, password, role };
        
        try {
          const success = await UserManager.saveUser(newUser);
          if (success) {
            Toast.success('User berhasil disimpan.');
            Modal.close('modal-user');
            await this.renderUsers();
          } else {
            Toast.error('Gagal menyimpan user.');
          }
        } catch (err) {
          Toast.error(err.message);
        }
      });
    }
  }

  async renderUsers() {
    const listBody = document.getElementById('users-list');
    if (!listBody) return;

    listBody.innerHTML = '';
    
    let users = [];
    try {
      users = await UserManager.getUsers();
    } catch (err) {
      Toast.error(err.message);
      return;
    }

    const activeUser = StorageManager.getActiveUser();

    if (users.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 32px; color: var(--text-secondary);">
            Belum ada user terdaftar.
          </td>
        </tr>
      `;
      return;
    }

    users.forEach(user => {
      const isSelf = activeUser && activeUser.username.toLowerCase() === user.username.toLowerCase();
      
      const badgeRole = user.role === 'admin' 
        ? `<span class="badge badge-success">Admin</span>`
        : `<span class="badge badge-default">User</span>`;

      const badgeStatus = isSelf
        ? `<span class="badge badge-user-active">Aktif (Anda)</span>`
        : `<span class="badge badge-default">Tersimpan</span>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-family: var(--font-mono); font-weight: 500;">${user.username}</td>
        <td style="font-weight: 500;">${user.name || user.username}</td>
        <td>${badgeRole}</td>
        <td>${badgeStatus}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon btn-edit-user" data-username="${user.username}" title="Edit User">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon btn-delete-user" data-username="${user.username}" ${isSelf ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''} title="Hapus User">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </div>
        </td>
      `;

      // Event listener Edit
      tr.querySelector('.btn-edit-user').addEventListener('click', (e) => {
        Helper.createRipple(e);
        const username = user.username;
        const matched = users.find(u => u.username.toLowerCase() === username.toLowerCase());
        if (matched) {
          document.getElementById('modal-user-title').textContent = 'Edit User';
          document.getElementById('user-form-username').value = matched.username;
          document.getElementById('user-form-username').disabled = true; // Prevent changing username
          document.getElementById('user-form-name').value = matched.name || '';
          document.getElementById('user-form-password').value = matched.password || '';
          document.getElementById('user-form-role').value = matched.role || 'user';
          Modal.open('modal-user');
        }
      });

      // Event listener Delete (only if not self)
      if (!isSelf) {
        tr.querySelector('.btn-delete-user').addEventListener('click', (e) => {
          Helper.createRipple(e);
          this.deleteTargetType = 'user';
          this.deleteTargetId = user.username;
          
          const confirmTextEl = document.getElementById('modal-confirm-delete-text');
          if (confirmTextEl) {
            confirmTextEl.innerHTML = `
              Apakah Anda yakin ingin menghapus pengguna <strong>"${user.name || user.username}"</strong> (${user.username})?
              <br><br>
              <span style="color: #EF4444; font-weight: 600;">PERINGATAN KERAS:</span> Menghapus akun ini akan mencabut seluruh hak akses login mereka secara permanen serta menghapus seluruh data yang terkait dengan akun ini dari sistem.
            `;
          }
          Modal.open('modal-confirm-delete');
        });
      }

      listBody.appendChild(tr);
    });
  }
}

// Instantiate the AppController on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  window.app = new AppController();
});

window.AppController = AppController;
