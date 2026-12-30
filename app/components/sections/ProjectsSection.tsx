"use client";

import { useState } from "react";
import { projects } from "@/app/data/projects";
import { DesktopIcon } from "@/app/components/DesktopIcon";
import { WindowFrame } from "@/app/components/WindowFrame";
import styles from "./ProjectsSection.module.css";

export function ProjectsSection() {
  const [order, setOrder] = useState("default");
  const items = [...projects];
  if (order === "name") items.sort((a, b) => a.title.localeCompare(b.title));
  if (order === "type") items.sort((a, b) => Number(!!b.demo) - Number(!!a.demo));

  return (
    <section id="projects">
      <WindowFrame
        title="Projects"
        windowId="projects"
        fragmentIds={projects.map(({ id }) => id)}
        icon={<DesktopIcon name="folder" />}
        className={styles.explorer}
        statusFields={[`${projects.length} object(s)`, `${projects.filter((p) => p.demo).length} playable in browser`]}
      >
        <div className={styles.details}>
          <div className={styles.columns}>
            <button type="button" aria-pressed={order === "name"} title="Arrange by name, or click again for original order"
              onClick={() => setOrder(order === "name" ? "default" : "name")}>
              Name {order === "name" && <span aria-hidden="true">▲</span>}
            </button>
            <span>Description</span>
            <button type="button" aria-pressed={order === "type"} title="Group by type, or click again for original order"
              onClick={() => setOrder(order === "type" ? "default" : "type")}>
              Type {order === "type" && <span aria-hidden="true">▲</span>}
            </button>
            <span>Links</span>
          </div>
          {items.map(({ id, title, description, stack, demo, repoHref }) => (
            <article key={id} id={id} tabIndex={-1}>
              <div className={styles.name}>
                <h3>
                  <DesktopIcon name="folder" size={20} />
                  {title}
                </h3>
                <span>{stack.join(", ")}</span>
              </div>
              <p>{description}</p>
              <span className={styles.kind}>{demo ? "Live" : "Source only"}</span>
              <div className={styles.links}>
                {demo && <a className="win-link" href={demo.href} target="_blank" rel="noreferrer"
                  aria-label={demo.label}>Open</a>}
                <a className="win-link" href={repoHref} target="_blank" rel="noreferrer"
                  aria-label={`Source code for ${title}`}>Source</a>
              </div>
            </article>
          ))}
        </div>
      </WindowFrame>
    </section>
  );
}
