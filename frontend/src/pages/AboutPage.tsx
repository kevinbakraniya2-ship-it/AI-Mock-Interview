import { Link } from 'react-router-dom'
import PrepwiseShell from '../components/PrepwiseShell'

export default function AboutPage() {
    return (
        <PrepwiseShell
            title="About Prepwise & Help Guide"
            subtitle="Everything you need to know about how this AI Mock Interview platform works."
        >
            <div className="space-y-6 text-sm leading-relaxed text-slate-700">
                <section>
                    <h2 className="text-base font-semibold text-slate-900">What is Prepwise?</h2>
                    <p className="mt-1">
                        Prepwise is a private, local-first AI Mock Interview &amp; Confidence Analyzer designed to help students
                        and job seekers practice real technical interviews at their own pace without external data sharing.
                    </p>
                </section>

                <section>
                    <h2 className="text-base font-semibold text-slate-900">How It Works</h2>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                        <li><strong>Upload Your Resume:</strong> Upload a PDF resume (with automatic OCR support for scanned PDFs) so AI understands your skills and projects.</li>
                        <li><strong>Generate Tailored Questions:</strong> Choose a target role and generate role-specific interview questions using local Ollama (Qwen3).</li>
                        <li><strong>Practice with Camera &amp; Voice:</strong> Record spoken answers via Faster-Whisper transcription while MediaPipe tracks gaze and head posture locally in your browser.</li>
                        <li><strong>Get Instant Scores &amp; PDF Reports:</strong> Receive detailed scores (Relevance, Technical Accuracy, Clarity), strengths, improvements, and downloadable PDF reports.</li>
                    </ol>
                </section>

                <section>
                    <h2 className="text-base font-semibold text-slate-900">Technology Stack</h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {['React', 'TypeScript', 'Tailwind CSS', 'Django REST Framework', 'PostgreSQL', 'Ollama Qwen3', 'Faster-Whisper', 'MediaPipe'].map(tech => (
                            <span key={tech} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
                                {tech}
                            </span>
                        ))}
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h2 className="text-base font-semibold text-slate-900">Founder &amp; Creator</h2>
                    <p className="mt-1 text-slate-600">
                        Built by <strong>Kevin Bakraniya</strong> — created to make realistic, resume-aware interview practice accessible and private for every student.
                    </p>
                </section>

                <div>
                    <Link
                        to="/interview/setup"
                        className="inline-block rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
                    >
                        Start Practicing →
                    </Link>
                </div>
            </div>
        </PrepwiseShell>
    )
}
