class CloudUser {

    static async getAll() {
        const { data, error } = await supabaseClient
            .from("users")
            .select("*")
            .order("username");

        if (error) throw error;

        return data || [];
    }

    static async save(user) {

        const { data: old } = await supabaseClient
            .from("users")
            .select("id")
            .eq("username", user.username)
            .maybeSingle();

        if (old) {

            const { error } = await supabaseClient
                .from("users")
                .update({
    full_name: user.name,
    password: user.password,
    role: user.role
})
                .eq("id", old.id);

            return !error;
        }

        const { error } = await supabaseClient
            .from("users")
            .insert({
    username: user.username,
    full_name: user.name,
    password: user.password,
    role: user.role
})

        return !error;
    }

    static async delete(username) {

        const { error } = await supabaseClient
            .from("users")
            .delete()
            .eq("username", username);

        return !error;
    }
}

window.CloudUser = CloudUser;