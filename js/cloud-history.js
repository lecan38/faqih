class CloudHistory {

    static async getAll() {

        const activeUser = StorageManager.getActiveUser();

        if (!activeUser) return [];

        let query = supabaseClient
            .from("history")
            .select("*")
            .order("created_at", { ascending: false });

        if (activeUser.role !== "admin") {
            query = query.eq("user_id", activeUser.id);
        }

        const { data, error } = await query;

        if (error) {
            console.error(error);
            return [];
        }

        return data || [];
    }

    static async add(history) {

        const { error } = await supabaseClient
            .from("history")
            .insert([{
    user_id: history.user_id,
    contact_name: history.contactName,
    phone: history.contactNumber,
    template_name: history.templateTitle,
    status: history.status
}]);

        if (error) {
            console.error(error);
            return false;
        }

        return true;
    }

    static async clear() {

    const activeUser = StorageManager.getActiveUser();

    if (!activeUser) return false;

    let query;

    if (activeUser.role === "admin") {

    query = supabaseClient
        .from("history")
        .delete()
        .not("id", "is", null);

} else {

    query = supabaseClient
        .from("history")
        .delete()
        .eq("user_id", activeUser.id);

}

    const { error } = await query;

    if (error) {
        console.error(error);
        return false;
    }

    return true;
}
    static async clearAll() {

        const activeUser = Cloud.getActiveUser();

        if (activeUser.role === "admin") {

            const { error } = await supabaseClient
                .from("history")
                .delete()
                .neq("id", "");

            if (error) throw error;

        } else {

            const { error } = await supabaseClient
                .from("history")
                .delete()
                .eq("user_id", activeUser.id);

            if (error) throw error;

        }

    }
    static async getTodayCount() {

    const activeUser = StorageManager.getActiveUser();

    if (!activeUser) return 0;

    // Waktu sekarang dalam WIB
    const now = new Date();

    // Offset WIB = UTC+7
    const offset = 7 * 60;

    // Konversi ke waktu WIB
    const wibNow = new Date(now.getTime() + (offset + now.getTimezoneOffset()) * 60000);

    // Awal hari WIB
    const startWib = new Date(wibNow);
    startWib.setHours(0, 0, 0, 0);

    // Akhir hari WIB
    const endWib = new Date(wibNow);
    endWib.setHours(23, 59, 59, 999);

    // Kembalikan lagi ke UTC untuk query Supabase
    const startUtc = new Date(startWib.getTime() - 7 * 60 * 60000);
    const endUtc = new Date(endWib.getTime() - 7 * 60 * 60000);

    let query = supabaseClient
        .from("history")
        .select("id", { count: "exact", head: true })
        .eq("status", "Berhasil dibuka")
        .gte("created_at", startUtc.toISOString())
        .lte("created_at", endUtc.toISOString());

    if (activeUser.role !== "admin") {
        query = query.eq("user_id", activeUser.id);
    }

    const { count, error } = await query;

    if (error) {
        console.error(error);
        return 0;
    }

    return count || 0;
}


}


window.CloudHistory = CloudHistory;