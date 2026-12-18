import { useEffect, useRef, useState } from 'react'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

type Metrics = { face: string; gaze: string; head: string }

export default function CameraPractice() {
    const videoRef = useRef<HTMLVideoElement>(null)
    const landmarkerRef = useRef<FaceLandmarker | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const frameRef = useRef<number>(0)
    const [running, setRunning] = useState(false)
    const [message, setMessage] = useState('')
    const [metrics, setMetrics] = useState<Metrics>({
        face: 'Not checked', gaze: 'Not checked', head: 'Not checked',
    })

    async function startCamera() {
        try {
            setMessage('Loading camera and face model…')
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user' },
                audio: false,
            })
            streamRef.current = stream
            const video = videoRef.current!
            video.srcObject = stream
            await video.play()

            const vision = await FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
            )
            landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
                baseOptions: { modelAssetPath: '/models/face_landmarker.task' },
                runningMode: 'VIDEO',
                numFaces: 1,
            })

            setRunning(true)
            setMessage('Camera is on. Video stays in this browser.')
            let lastRun = 0

            const analyze = (now: number) => {
                const detector = landmarkerRef.current
                if (detector && video.readyState >= 2 && now - lastRun > 120) {
                    lastRun = now
                    const faces = detector.detectForVideo(video, now).faceLandmarks
                    if (!faces.length) {
                        setMetrics({ face: 'Not visible', gaze: 'Not available', head: 'Not available' })
                    } else {
                        const p = faces[0]
                        const eyeMid = (p[33].x + p[263].x) / 2
                        const eyeWidth = Math.abs(p[33].x - p[263].x)
                        const noseOffset = (p[1].x - eyeMid) / eyeWidth
                        const head = noseOffset > 0.16 ? 'Turned toward screen-right'
                            : noseOffset < -0.16 ? 'Turned toward screen-left' : 'Facing camera'
                        const iris = (p[468].x + p[473].x) / 2
                        const gaze = iris > eyeMid + eyeWidth * 0.08 ? 'Approx. screen-right'
                            : iris < eyeMid - eyeWidth * 0.08 ? 'Approx. screen-left' : 'Approx. screen-center'
                        setMetrics({ face: 'Visible', gaze, head })
                    }
                }
                frameRef.current = requestAnimationFrame(analyze)
            }
            frameRef.current = requestAnimationFrame(analyze)
        } catch {
            setMessage('Camera/model error: allow camera access and check internet for the model files.')
            stopCamera()
        }
    }

    function stopCamera() {
        cancelAnimationFrame(frameRef.current)
        streamRef.current?.getTracks().forEach(track => track.stop())
        streamRef.current = null
        landmarkerRef.current?.close()
        landmarkerRef.current = null
        setRunning(false)
    }

    useEffect(() => () => {
        cancelAnimationFrame(frameRef.current)
        streamRef.current?.getTracks().forEach(track => track.stop())
        landmarkerRef.current?.close()
    }, [])

    return (
        <div className="mt-5 space-y-4">
            <video ref={videoRef} muted playsInline className="w-full rounded-xl bg-slate-900" />
            <div className="flex gap-3">
                {!running
                    ? <button onClick={startCamera} className="rounded-lg bg-violet-600 px-4 py-2 text-white">Start camera</button>
                    : <button onClick={stopCamera} className="rounded-lg bg-slate-700 px-4 py-2 text-white">Stop camera</button>}
            </div>
            <p role="status" className="text-sm">{message}</p>
            <ul className="text-sm text-slate-600">
                <li>Face visibility: {metrics.face}</li>
                <li>Estimated gaze direction: {metrics.gaze}</li>
                <li>Head direction: {metrics.head}</li>
            </ul>
            <p className="text-xs text-slate-500">
                These are approximate visual indicators, not confidence or personality scores.
            </p>
        </div>
    )
}