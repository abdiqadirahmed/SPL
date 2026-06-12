// ⚠️ WARNING: In a production app, credentials should NEVER be stored on the client.
// This is an offline-first implementation for demo and local-use purposes.

export const ADMIN_CREDENTIALS = {
    // Shared password for demo
    PASSWORD: 'admin123',
    
    // Roles mapping
    ROLES: {
        SUPER: 'super' as const,
        ADMIN: 'admin' as const
    }
};
