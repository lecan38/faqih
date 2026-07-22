class CloudContact {

    static async getAll() {

        const user = Cloud.getActiveUser();

        if (!user) return [];

        const { data, error } = await supabaseClient
            .from("contacts")
            .select("*")
            .eq("user_id", user.id)
            .order("nama");

        if (error) {
            console.error(error);
            return [];
        }

        return data || [];
    }

    static async add(contact) {

    let ownerId = Cloud.getActiveUser().id;

    // Jika admin memilih user lain
    if (contact.createdBy) {

        const { data: owner, error: ownerError } = await supabaseClient
            .from("users")
            .select("id")
            .eq("username", contact.createdBy)
            .maybeSingle();

        if (ownerError) {
            console.error(ownerError);
            return false;
        }

        if (owner) {
            ownerId = owner.id;
        }
    }

    const { error } = await supabaseClient
        .from("contacts")
        .insert({
            user_id: ownerId,
            nama: contact.name,
            nomor: contact.number,
            kategori: contact.category
        });

    if (error) {
        console.error(error);
        return false;
    }

    return true;
}
static async update(id, contact) {

    const { error } = await supabaseClient
        .from("contacts")
        .update({
            nama: contact.name,
            nomor: contact.number,
            kategori: contact.category
        })
        .eq("id", id);

    if (error) {
        console.error(error);
        return false;
    }

    return true;
}
static async delete(id) {

    const { error } = await supabaseClient
        .from("contacts")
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
            .from("contacts")
            .delete()
            .neq("id", "");

        if (error) throw error;

    } else {

        const { error } = await supabaseClient
            .from("contacts")
            .delete()
            .eq("user_id", activeUser.id);

        if (error) throw error;

    }
}
}

window.CloudContact = CloudContact;

