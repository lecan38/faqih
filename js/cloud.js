class Cloud {

    // ==========================
    // LOGIN
    // ==========================
    static async login(username, password) {

        const { data, error } = await supabaseClient
            .from("users")
            .select("*")
            .eq("username", username)
            .eq("password", password)
            .single();

        if (error) return null;

        localStorage.setItem(
            "WA_BROADCAST_ACTIVE_USER",
            JSON.stringify(data)
        );

        return data;
    }

    // ==========================
    // USER AKTIF
    // ==========================
    static getActiveUser() {

    const user = localStorage.getItem("WA_BROADCAST_ACTIVE_USER");

    if (!user) return null;

    try {
        return JSON.parse(user);
    } catch (e) {
        console.warn("Invalid active user:", user);

        localStorage.removeItem("WA_BROADCAST_ACTIVE_USER");

        return null;
    }

}

}
window.Cloud = Cloud;
