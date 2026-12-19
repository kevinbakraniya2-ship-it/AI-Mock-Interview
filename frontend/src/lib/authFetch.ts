const REFRESH_URL = 'http://127.0.0.1:8000/api/v1/auth/refresh/'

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
