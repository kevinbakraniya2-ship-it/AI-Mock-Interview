export const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '')
const REFRESH_URL = `${API_BASE}/auth/refresh/`

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
    if (refreshPromise) return refreshPromise

    const refresh = localStorage.getItem('refresh')
    if (!refresh) return null

    refreshPromise = fetch(REFRESH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
    })
        .then(async res => {
            if (!res.ok) {
                localStorage.removeItem('access')
                localStorage.removeItem('refresh')
                return null
            }
            const data = await res.json()
            if (data.access) localStorage.setItem('access', data.access)
            if (data.refresh) localStorage.setItem('refresh', data.refresh)
            return data.access || null
        })
        .catch(() => null)
        .finally(() => {
            refreshPromise = null
        })

    return refreshPromise
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const token = localStorage.getItem('access') || ''
    const headers = new Headers(init.headers)
    if (token) headers.set('Authorization', `Bearer ${token}`)

    const response = await fetch(input, { ...init, headers })
    if (response.status !== 401) return response

    const nextToken = await refreshAccessToken()
    if (!nextToken) return response

    const retryHeaders = new Headers(init.headers)
    retryHeaders.set('Authorization', `Bearer ${nextToken}`)
    return fetch(input, { ...init, headers: retryHeaders })
}

export type UserProfile = { id: number; email: string; first_name: string; last_name: string }

export function getDisplayName(user: UserProfile | null): string {
    if (!user) return 'Guest'
    const full = `${user.first_name} ${user.last_name}`.trim()
    return full || user.email.split('@')[0]
}

export function getInitials(user: UserProfile | null): string {
    if (!user) return 'IN'
    const parts = `${user.first_name} ${user.last_name}`.trim().split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    const base = parts[0] || user.email.split('@')[0] || 'U'
    return base.slice(0, 2).toUpperCase()
}

export async function fetchMe(): Promise<UserProfile | null> {
    if (!localStorage.getItem('access')) return null
    try {
        const res = await authFetch(`${API_BASE}/auth/me/`)
        if (!res.ok) return null
        return await res.json()
    } catch {
        return null
    }
}
