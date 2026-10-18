import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  GithubIcon,
  buttonVariants,
} from "@portfolio/ui";
import { ExternalLink } from "lucide-react";
import type { Project } from "@/content/site";

export function ProjectCard({ project, repoUrl }: { project: Project; repoUrl: string }) {
  const sourceUrl = `${repoUrl}/tree/main/${project.repoPath}`;
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>{project.name}</CardTitle>
        <CardDescription>{project.summary}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {project.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <ul className="flex flex-wrap gap-1.5" aria-label="Tech stack">
          {project.tech.map((t) => (
            <li key={t}>
              <Badge variant="secondary">{t}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="gap-2">
        {project.demoUrl ? (
          <a href={project.demoUrl} className={buttonVariants({ size: "sm" })}>
            <ExternalLink aria-hidden /> Live demo <span className="sr-only">of {project.name}</span>
          </a>
        ) : (
          <span className="text-muted-foreground text-xs">Live demo coming soon</span>
        )}
        <a href={sourceUrl} className={buttonVariants({ size: "sm", variant: "outline" })}>
          <GithubIcon className="size-4" /> Source <span className="sr-only">for {project.name}</span>
        </a>
      </CardFooter>
    </Card>
  );
}
