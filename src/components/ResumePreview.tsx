
import type { ResumeData } from '../types';

interface ResumePreviewProps {
  data: ResumeData;
}

function ResumePreview({ data }: ResumePreviewProps) {
  return (
    <div className="max-w-3xl mx-auto print:max-w-none">
      <div className="p-6 border border-gray-100 rounded-md">
        <header className="mb-4">
          <h1 className="text-2xl font-bold">{data.fullName}</h1>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="text-sm text-gray-600">{data.title}</div>
            <div className="text-sm text-gray-500">
              <span>{data.email}</span>
              <span className="mx-2">•</span>
              <span>{data.phone}</span>
              <span className="mx-2">•</span>
              <span>{data.location}</span>
            </div>
          </div>
        </header>

        <section className="mb-4">
          <h3 className="font-semibold text-md mb-1">Summary</h3>
          <p className="text-sm text-gray-700 whitespace-pre-line">{data.summary}</p>
        </section>

        <section className="mb-4">
          <h3 className="font-semibold text-md mb-2">Experience</h3>
          <div className="space-y-3">
            {data.experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{exp.position}</div>
                    <div className="text-sm text-gray-600">{exp.company}</div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {exp.start} — {exp.end}
                  </div>
                </div>
                {exp.details && <p className="text-sm text-gray-700 mt-1">{exp.details}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="mb-4">
          <h3 className="font-semibold text-md mb-2">Education</h3>
          <div className="space-y-3">
            {data.education.map((edu) => (
              <div key={edu.id}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{edu.degree}</div>
                    <div className="text-sm text-gray-600">{edu.school}</div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {edu.start} — {edu.end}
                  </div>
                </div>
                {edu.details && <p className="text-sm text-gray-700 mt-1">{edu.details}</p>}
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="font-semibold text-md mb-2">Skills</h3>
          <div className="flex flex-wrap gap-2">
            {data.skills.map((s, i) => (
              <span key={i} className="text-xs px-2 py-1 rounded border text-gray-700">
                {s}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ResumePreview;