class CloudTemplate {

    static async getAll() {

    const user = Cloud.getActiveUser();

    if (!user) return [];

    let query = supabaseClient
        .from("templates")
        .select("id, user_id, is_global, judul, kategori, pesan, created_at")
        .order("judul");

    if (user.role !== "admin") {

        query = query.or(
            `user_id.eq.${user.id},is_global.eq.true`
        );

    }

    const { data, error } = await query;

    if (error) {
        console.error(error);
        return [];
    }

    return data || [];

}

    static async add(template) {

        console.log("Template diterima:", template);

        const user = Cloud.getActiveUser();

        const { error } = await supabaseClient
            .from("templates")
            .insert({
    user_id: user.id,
    judul: template.title,
    kategori: template.category,
    pesan: template.message,
    is_global: template.is_global ?? false
});

        if (error) {
            console.error(error);
            return false;
        }

        return true;

    }

    static async update(id, template) {

        console.log("UPDATE TEMPLATE:", template);

        const { data, error } = await supabaseClient
    .from("templates")
    .update({
        judul: template.title,
        kategori: template.category,
        pesan: template.message,
        is_global: template.is_global
    })
    .eq("id", id)
    .select();

console.log("DATA UPDATE:", data);
console.log("ERROR UPDATE:", error);

        if (error) {
            console.error(error);
            return false;
        }

        return true;

    }

    static async delete(id) {

        const { error } = await supabaseClient
            .from("templates")
            .delete()
            .eq("id", id);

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
                .from("templates")
                .delete()
                .neq("id", "");

            if (error) throw error;

        } else {

            const { error } = await supabaseClient
                .from("templates")
                .delete()
                .eq("user_id", activeUser.id);

            if (error) throw error;

        }

    }

}


window.CloudTemplate = CloudTemplate;