import { Badge, GithubIcon, ThemeToggle, buttonVariants } from "@portfolio/ui";
import { Mail } from "lucide-react";
import { ProjectCard } from "@/components/project-card";
import { projects, site, skills } from "@/content/site";

const nav = [
  { href: "#about", label: "About" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

export default function Home() {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: site.role,
    url: site.url,
    sameAs: [site.links.github, site.links.linkedin].filter(Boolean),
  };

  return (
    <>
      <a
        href="#main"
        className="focus:bg-background sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
        <nav aria-label="Primary" className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
          <a href="#top" className="font-semibold">
            {site.name}
          </a>
          <ul className="ml-auto hidden gap-5 text-sm sm:flex">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="text-muted-foreground hover:text-foreground">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="ml-auto sm:ml-0">
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4">
        <section id="top" className="py-20 sm:py-28" aria-labelledby="hero-title">
          <Badge>{site.role}</Badge>
          <h1 id="hero-title" className="mt-4 text-4xl font-bold tracking-tight sm:text-6xl">
            {site.name}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl text-xl">{site.headline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#projects" className={buttonVariants({ size: "lg" })}>
              View projects
            </a>
            <a href={site.links.github} className={buttonVariants({ size: "lg", variant: "outline" })}>
              <GithubIcon className="size-4" /> GitHub
            </a>
          </div>
        </section>

        <section id="about" className="scroll-mt-20 py-12" aria-labelledby="about-title">
          <h2 id="about-title" className="text-2xl font-semibold">
            About
          </h2>
          <p className="text-muted-foreground mt-4 max-w-3xl leading-7">{site.summary}</p>
          {site.location && <p className="text-muted-foreground mt-2 text-sm">{site.location}</p>}
        </section>

        <section id="projects" className="scroll-mt-20 py-12" aria-labelledby="projects-title">
          <h2 id="projects-title" className="text-2xl font-semibold">
            Projects
          </h2>
          <p className="text-muted-foreground mt-2 max-w-3xl">
            Each project is a standalone, tested Next.js app with a live demo. Without an API key they run in a clearly
            labelled demo mode.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {projects.map((p) => (
              <ProjectCard key={p.slug} project={p} repoUrl={site.repoUrl} />
            ))}
          </div>
        </section>

        <section id="skills" className="scroll-mt-20 py-12" aria-labelledby="skills-title">
          <h2 id="skills-title" className="text-2xl font-semibold">
            Skills
          </h2>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2">
            {skills.map((s) => (
              <div key={s.group}>
                <dt className="font-medium">{s.group}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {s.items.map((i) => (
                    <Badge key={i} variant="outline">
                      {i}
                    </Badge>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" className="scroll-mt-20 py-12 pb-24" aria-labelledby="contact-title">
          <h2 id="contact-title" className="text-2xl font-semibold">
            Contact
          </h2>
          <p className="text-muted-foreground mt-4">
            Open to AI engineering roles.{" "}
            {site.email ? "The fastest way to reach me is email." : "Reach me through GitHub."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {site.email && (
              <a href={`mailto:${site.email}`} className={buttonVariants()}>
                <Mail aria-hidden /> {site.email}
              </a>
            )}
            <a href={site.links.github} className={buttonVariants({ variant: site.email ? "outline" : "default" })}>
              <GithubIcon className="size-4" /> GitHub
            </a>
            {site.links.linkedin && (
              <a href={site.links.linkedin} className={buttonVariants({ variant: "outline" })}>
                LinkedIn
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="text-muted-foreground border-t py-6 text-center text-xs">
        © {new Date().getFullYear()} {site.name}. Built with Next.js and Tailwind CSS.
      </footer>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
