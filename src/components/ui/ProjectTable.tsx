"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Project } from "@/lib/projects";
import { trackProjectView } from "@/lib/gtm";

// Basic chevron icon component
const ChevronDown = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export default function ProjectTable({ initialProjects }: { initialProjects?: Project[] }) {
  const { lang } = useLanguage();
  const hasInitial = !!initialProjects && initialProjects.length > 0;
  const [projects, setProjects] = useState<Project[]>(initialProjects ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const [openId, setOpenId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    if (hasInitial) return;
    fetch("/api/vaka-calismalari")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setProjects(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [hasInitial]);

  const toggle = (project: Project) => {
    const isOpening = openId !== project.id;
    setOpenId(isOpening ? project.id : null);
    if (isOpening) {
      trackProjectView({
        project_id: project.id,
        project_company: project.company,
        project_title: lang === "tr" ? project.titleTR : project.titleEN,
        project_category: lang === "tr" ? project.categoryTR : project.categoryEN,
      });
    }
  };

  return (
    <>
    {/* Lightbox */}
    {lightbox && (
      <div
        onClick={() => setLightbox(null)}
        style={{
          position: "fixed", inset: 0, zIndex: 9999,
          backgroundColor: "rgba(0,0,0,0.85)",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "zoom-out",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={lightbox}
          alt="Tam görüntü"
          onClick={(e) => e.stopPropagation()}
          style={{
            maxWidth: "90vw", maxHeight: "90vh",
            objectFit: "contain",
            borderRadius: "8px",
            boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
          }}
        />
        <button
          onClick={() => setLightbox(null)}
          style={{
            position: "absolute", top: "20px", right: "24px",
            background: "rgba(255,255,255,0.15)", border: "none",
            color: "#fff", fontSize: "1.5rem", width: "40px", height: "40px",
            borderRadius: "50%", cursor: "pointer", lineHeight: 1,
          }}
        >×</button>
      </div>
    )}
    <div className="w-full rounded-2xl border border-border bg-white shadow-[var(--shadow-card)] overflow-hidden">
      {/* Table Header */}
      <div className="hidden md:grid grid-cols-[60px_1fr_200px_200px_50px] gap-4 p-5 lg:p-6 bg-surface-secondary border-b border-border text-xs font-semibold uppercase tracking-wider text-ink-muted">
        <div>#</div>
        <div>{lang === "tr" ? "Şirket / Proje" : "Company / Project"}</div>
        <div>{lang === "tr" ? "Kategori" : "Category"}</div>
        <div>{lang === "tr" ? "Ana Sonuç" : "Main Result"}</div>
        <div></div>
      </div>

      {/* Table Body */}
      <div className="flex flex-col">
        {loading && (
          <div className="p-6 text-center text-ink-muted text-sm">
            {lang === "tr" ? "Yükleniyor..." : "Loading..."}
          </div>
        )}
        {!loading && projects.length === 0 && (
          <div className="p-6 text-center text-ink-muted text-sm">
            {lang === "tr" ? "Henüz vaka çalışması yok." : "No case studies yet."}
          </div>
        )}
        {projects.map((project, index) => {
          const isOpen = openId === project.id;
          const title = lang === "tr" ? project.titleTR : project.titleEN;
          const category = lang === "tr" ? project.categoryTR : project.categoryEN;
          const result = lang === "tr" ? project.resultTR : project.resultEN;
          const problem = lang === "tr" ? project.problemTR : project.problemEN;
          const solution = lang === "tr" ? project.solutionTR : project.solutionEN;

          return (
            <div key={project.id} className="flex flex-col border-b border-border last:border-b-0">
              {/* Row Header */}
              <div
                className={`grid grid-cols-1 md:grid-cols-[60px_1fr_200px_200px_50px] gap-4 p-5 lg:p-6 items-center cursor-pointer transition-colors ${
                  isOpen ? "bg-surface-secondary" : "hover:bg-surface-secondary"
                }`}
                onClick={() => toggle(project)}
              >
                <div className="hidden md:block text-xl font-bold text-accent">
                  {index + 1}
                </div>

                <div className="flex items-center gap-3">
                  {/* Logo */}
                  <div
                    className="w-12 h-12 rounded-lg bg-white border border-border flex items-center justify-center text-orange font-bold text-xl overflow-hidden shrink-0"
                    style={project.logo ? { cursor: "zoom-in" } : {}}
                    onClick={project.logo ? (e) => { e.stopPropagation(); setLightbox(project.logo!); } : undefined}
                  >
                    {project.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={project.logo}
                        alt={project.company}
                        style={{ width: "100%", height: "100%", objectFit: "contain", padding: "4px" }}
                      />
                    ) : (
                      project.company.charAt(0)
                    )}
                  </div>
                  <div className="flex flex-col">
                    <h3 className="font-semibold text-lg text-ink leading-tight m-0">
                      {project.company}
                    </h3>
                    <span className="text-sm font-medium text-ink-muted md:hidden">
                      {title}
                    </span>
                  </div>
                </div>

                <div className="hidden md:block">
                  <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold bg-accent/10 border border-accent/20 text-[#086327]">
                    {category}
                  </span>
                </div>

                <div className="font-bold text-ink hidden md:block">{result}</div>

                <div className="flex items-center justify-between md:justify-end">
                  <span className="font-bold text-accent md:hidden">{result}</span>
                  <ChevronDown
                    className={`text-ink-muted transition-transform duration-300 ${
                      isOpen ? "rotate-180 text-accent" : "rotate-0"
                    }`}
                  />
                </div>
              </div>

              {/* Accordion Content */}
              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  isOpen ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
                }`}
              >
                <div className="p-5 lg:p-8 bg-surface-secondary/50 border-t border-border">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    {/* Problem */}
                    <div>
                      <h4 className="text-sm font-bold text-orange uppercase tracking-wider mb-2">
                        Problem
                      </h4>
                      <p className="text-ink-secondary leading-relaxed">
                        {problem}
                      </p>
                    </div>
                    {/* Solution */}
                    <div>
                      <h4 className="text-sm font-bold text-accent uppercase tracking-wider mb-2">
                        {lang === "tr" ? "Çözüm" : "Solution"}
                      </h4>
                      <p className="text-ink-secondary leading-relaxed">
                        {solution}
                      </p>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="flex flex-wrap gap-8 py-6 border-y border-border/60 mb-6">
                    {project.metrics.map((metric, i) => (
                      <div key={i} className="flex flex-col gap-1">
                        <span className="text-3xl font-extrabold text-ink bg-clip-text">
                          {metric.value}
                        </span>
                        <span className="text-sm font-medium text-ink-muted">
                          {lang === "tr" ? metric.labelTR : metric.labelEN}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Tech Tags */}
                  <div className="flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-white border border-border px-3 py-1.5 text-xs font-semibold text-ink-secondary shadow-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}
