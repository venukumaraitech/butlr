import { scopeProjectRef } from "@butlr/client-runtime/environment";
import {
  BUTLR_BOARD_COLUMNS,
  type ButlrBoardColumn,
  type ButlrBoardMutation,
  type EnvironmentId,
  type ProjectId,
} from "@butlr/contracts";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  BotIcon,
  EllipsisIcon,
  FileTextIcon,
  MessageSquareIcon,
  PlayIcon,
  PlusIcon,
} from "lucide-react";
import { T, useGT, useMessages } from "gt-react";
import { useState, type DragEvent } from "react";

import { WorkspaceBreadcrumb, WorkspaceBreadcrumbItem } from "~/components/WorkspaceBreadcrumb";
import { WorkspacePageHeader } from "~/components/WorkspacePageHeader";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "~/components/ui/menu";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { SidebarInset } from "~/components/ui/sidebar";
import { Textarea } from "~/components/ui/textarea";
import { toastManager } from "~/components/ui/toast";
import { isElectron } from "~/env";
import { useNewThreadHandler } from "~/hooks/useHandleNewThread";
import { cn } from "~/lib/utils";
import { useProjects, useThreadShells } from "~/state/entities";
import { projectEnvironment } from "~/state/projects";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import { butlrBoardLive, butlrBoardUpdate } from "../state";
import type { BoardThreadState } from "@butlr/shared/butlrBoard";

import { boardColumns, dropIndex, type BoardCardView } from "./board.logic";
import { useCreateButlrMd } from "../useCreateButlrMd";

export interface BoardSearch {
  readonly env?: string;
  readonly project?: string;
}

const CARD_DRAG_TYPE = "application/x-butlr-card";

function useColumnLabels(): Record<ButlrBoardColumn, string> {
  const gt = useGT();
  return {
    ideas: gt("Ideas", { $context: "Kanban column" }),
    todo: gt("To do", { $context: "Kanban column" }),
    doing: gt("Doing", { $context: "Kanban column" }),
    review: gt("Review", { $context: "Kanban column, work waiting on the person" }),
    done: gt("Done", { $context: "Kanban column" }),
  };
}

/** A project's Kanban board: the person's and their agents' to-dos, moved by linked threads. */
export function BoardPage() {
  const gt = useGT();
  const search = useSearch({ from: "/_chat/board" });
  const navigate = useNavigate({ from: "/board" });
  const projects = useProjects().filter((project) => project.isScratch !== true);
  const project =
    projects.find((entry) => entry.environmentId === search.env && entry.id === search.project) ??
    projects[0];

  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <div className="flex min-h-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron} reserveNativeControls className="bg-background">
          <WorkspaceBreadcrumb ariaLabel={gt("Board breadcrumb")}>
            <WorkspaceBreadcrumbItem current>
              <h1 className="truncate">
                <T context="page title, a project's Kanban board">Board</T>
              </h1>
            </WorkspaceBreadcrumbItem>
          </WorkspaceBreadcrumb>
          <div className="min-w-0 flex-1" />
          {projects.length > 0 && project ? (
            <div className="flex items-center gap-2 [-webkit-app-region:no-drag]">
              <ButlrMdButton
                environmentId={project.environmentId}
                workspaceRoot={project.workspaceRoot}
              />
              <Select
                value={`${project.environmentId}\n${project.id}`}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  const [env = "", id = ""] = value.split("\n");
                  void navigate({ search: { env, project: id } });
                }}
              >
                <SelectTrigger size="sm" className="w-48" aria-label={gt("Project")}>
                  <SelectValue>{project.title}</SelectValue>
                </SelectTrigger>
                <SelectPopup align="end" alignItemWithTrigger={false}>
                  {projects.map((entry) => (
                    <SelectItem
                      key={`${entry.environmentId}:${entry.id}`}
                      hideIndicator
                      value={`${entry.environmentId}\n${entry.id}`}
                    >
                      {entry.title}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </div>
          ) : null}
        </WorkspacePageHeader>
        {project ? (
          <ProjectBoard
            key={`${project.environmentId}:${project.id}`}
            environmentId={project.environmentId}
            projectId={project.id}
          />
        ) : (
          <p className="p-6 text-muted-foreground text-sm">
            <T>Add a project to start its board.</T>
          </p>
        )}
      </div>
    </SidebarInset>
  );
}

/** Adds the project's BUTLR.md from a template when it has none; opens nothing else. */
function ButlrMdButton(props: {
  readonly environmentId: EnvironmentId;
  readonly workspaceRoot: string;
}) {
  const target = {
    environmentId: props.environmentId,
    input: { cwd: props.workspaceRoot, relativePath: "BUTLR.md" },
  };
  const existing = useEnvironmentQuery(projectEnvironment.readFile(target), useMessages());
  const createButlrMd = useCreateButlrMd();
  // Offered once the read says the file is missing; the server never overwrites one anyway.
  if (existing.data !== null || existing.error === null) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        if (await createButlrMd(props.environmentId, props.workspaceRoot)) existing.refresh();
      }}
    >
      <FileTextIcon aria-hidden />
      <T>Add BUTLR.md</T>
    </Button>
  );
}

function ProjectBoard(props: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
}) {
  const gt = useGT();
  const labels = useColumnLabels();
  const boardQuery = useEnvironmentQuery(
    butlrBoardLive({ environmentId: props.environmentId, input: { projectId: props.projectId } }),
    useMessages(),
  );
  const threads = useThreadShells();
  const update = useAtomCommand(butlrBoardUpdate, { label: "board update", reportFailure: false });
  const startThread = useNewThreadHandler();
  const [dragging, setDragging] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<ButlrBoardColumn | null>(null);

  const board = boardQuery.data;
  const threadFor = (threadId: string) =>
    threads.find(
      (thread) => thread.environmentId === props.environmentId && thread.id === threadId,
    );
  const columns = boardColumns(board, threadFor);

  const change = async (mutation: ButlrBoardMutation) => {
    const result = await update({
      environmentId: props.environmentId,
      input: { projectId: props.projectId, mutation },
    });
    if (result._tag === "Failure") {
      toastManager.add({ type: "error", title: gt("Could not change the board.") });
    }
  };

  const start = async (view: BoardCardView) => {
    const { card } = view;
    const prompt = card.notes.trim() ? `${card.title}\n\n${card.notes}` : card.title;
    const created = await startThread(scopeProjectRef(props.environmentId, props.projectId), {
      prompt,
    });
    if (created === null) return;
    // The card moves to Doing on its own once the thread starts working.
    await change({ type: "link", cardId: card.id, threadId: created.threadId });
  };

  const drop = (column: ButlrBoardColumn, beforeId: string | null) => (event: DragEvent) => {
    event.preventDefault();
    const cardId = event.dataTransfer.getData(CARD_DRAG_TYPE);
    setDragging(null);
    setOverColumn(null);
    if (!cardId || !board) return;
    const index = dropIndex(board, column, cardId, beforeId);
    void change({ type: "move", cardId, column, ...(index === undefined ? {} : { index }) });
  };

  if (boardQuery.error !== null && board === null) {
    return <p className="p-6 text-destructive-foreground text-sm">{boardQuery.error}</p>;
  }

  return (
    <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4">
      {BUTLR_BOARD_COLUMNS.map((column) => (
        <section
          key={column}
          aria-label={labels[column]}
          className={cn(
            "flex max-h-full min-w-52 max-w-80 flex-1 basis-0 flex-col rounded-2xl border bg-muted/40 transition-colors",
            overColumn === column && "border-foreground/40 bg-muted",
          )}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes(CARD_DRAG_TYPE)) return;
            event.preventDefault();
            setOverColumn(column);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setOverColumn(null);
            }
          }}
          onDrop={drop(column, null)}
        >
          <header className="flex items-center justify-between px-3 pt-3 pb-2">
            <h2 className="font-medium text-sm">{labels[column]}</h2>
            <span className="text-muted-foreground text-xs tabular-nums">
              {columns[column].length}
            </span>
          </header>
          <div className="flex min-h-12 flex-col gap-2 overflow-y-auto px-2 pb-2">
            {columns[column].map((view) => (
              <BoardCard
                key={view.card.id}
                view={view}
                environmentId={props.environmentId}
                dragging={dragging === view.card.id}
                labels={labels}
                onDragStart={(event) => {
                  event.dataTransfer.setData(CARD_DRAG_TYPE, view.card.id);
                  event.dataTransfer.effectAllowed = "move";
                  setDragging(view.card.id);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setOverColumn(null);
                }}
                onDrop={drop(column, view.card.id)}
                onChange={change}
                onStart={() => void start(view)}
              />
            ))}
          </div>
          <AddCard onAdd={(title) => change({ type: "add", title, column })} />
        </section>
      ))}
    </div>
  );
}

function BoardCard(props: {
  readonly view: BoardCardView;
  readonly environmentId: EnvironmentId;
  readonly dragging: boolean;
  readonly labels: Record<ButlrBoardColumn, string>;
  readonly onDragStart: (event: DragEvent) => void;
  readonly onDragEnd: () => void;
  readonly onDrop: (event: DragEvent) => void;
  readonly onChange: (mutation: ButlrBoardMutation) => Promise<void>;
  readonly onStart: () => void;
}) {
  const gt = useGT();
  const navigate = useNavigate();
  const { card, thread } = props.view;
  const [editing, setEditing] = useState(false);
  const open = () => {
    if (card.threadId === null) props.onStart();
    else
      void navigate({
        to: "/$environmentId/$threadId",
        params: { environmentId: props.environmentId, threadId: card.threadId },
      });
  };
  const threadLabel = {
    working: gt("Working", { $context: "thread state on a board card" }),
    "needs-you": gt("Needs you", { $context: "thread state on a board card" }),
    idle: gt("Waiting", { $context: "thread state on a board card" }),
    settled: gt("Settled", { $context: "thread state on a board card" }),
    missing: gt("Not started", { $context: "linked thread not sent yet, on a board card" }),
  } satisfies Record<BoardThreadState, string>;

  if (editing) {
    return (
      <CardEditor
        title={card.title}
        notes={card.notes}
        onCancel={() => setEditing(false)}
        onSave={async (title, notes) => {
          setEditing(false);
          await props.onChange({ type: "edit", cardId: card.id, title, notes });
        }}
      />
    );
  }

  return (
    <article
      draggable
      onDragStart={props.onDragStart}
      onDragEnd={props.onDragEnd}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.stopPropagation();
        props.onDrop(event);
      }}
      onClick={open}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={
        card.threadId === null
          ? gt("Start a thread for {title}", { title: card.title })
          : gt("Open the thread for {title}", { title: card.title })
      }
      className={cn(
        "group cursor-pointer rounded-xl border bg-card p-3 shadow-xs/5 outline-none transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing",
        props.dragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-sm leading-snug">{card.title}</p>
        {/* The menu lives inside the card; its clicks must not open the thread too. */}
        <span
          className="contents"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <Menu>
            <MenuTrigger
              render={
                <Button size="icon-xs" variant="ghost-muted" aria-label={gt("Card actions")} />
              }
            >
              <EllipsisIcon aria-hidden />
            </MenuTrigger>
            <MenuPopup align="end">
              {card.threadId === null ? (
                <MenuItem onClick={props.onStart}>
                  <T>Start a thread</T>
                </MenuItem>
              ) : (
                <MenuItem
                  render={
                    <Link
                      to="/$environmentId/$threadId"
                      params={{ environmentId: props.environmentId, threadId: card.threadId }}
                    />
                  }
                >
                  <T>Open thread</T>
                </MenuItem>
              )}
              <MenuSub>
                <MenuSubTrigger>
                  <T>Move to</T>
                </MenuSubTrigger>
                <MenuSubPopup>
                  {BUTLR_BOARD_COLUMNS.filter((column) => column !== card.column).map((column) => (
                    <MenuItem
                      key={column}
                      onClick={() => void props.onChange({ type: "move", cardId: card.id, column })}
                    >
                      {props.labels[column]}
                    </MenuItem>
                  ))}
                </MenuSubPopup>
              </MenuSub>
              <MenuItem onClick={() => setEditing(true)}>
                <T>Edit</T>
              </MenuItem>
              {card.threadId !== null ? (
                <MenuItem
                  onClick={() =>
                    void props.onChange({ type: "link", cardId: card.id, threadId: null })
                  }
                >
                  <T>Unlink thread</T>
                </MenuItem>
              ) : null}
              <MenuSeparator />
              <MenuItem
                variant="destructive"
                onClick={() => void props.onChange({ type: "remove", cardId: card.id })}
              >
                <T>Remove</T>
              </MenuItem>
            </MenuPopup>
          </Menu>
        </span>
      </div>
      {card.notes ? (
        <p className="mt-1 line-clamp-3 text-muted-foreground text-xs leading-relaxed">
          {card.notes}
        </p>
      ) : null}
      {card.createdBy === "agent" || card.threadId !== null ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {card.createdBy === "agent" ? (
            <Badge variant="secondary" size="sm">
              <BotIcon aria-hidden />
              <T context="board card added by a coding agent">Agent</T>
            </Badge>
          ) : null}
          {card.threadId !== null ? (
            <Badge variant={thread === "needs-you" ? "warning" : "outline"} size="sm">
              {threadLabel[thread]}
            </Badge>
          ) : null}
        </div>
      ) : null}
      <span className="mt-2 hidden items-center gap-1 text-muted-foreground text-xs group-hover:flex group-focus-visible:flex">
        {card.threadId === null ? (
          <>
            <PlayIcon aria-hidden className="size-3" />
            <T>Start a thread</T>
          </>
        ) : (
          <>
            <MessageSquareIcon aria-hidden className="size-3" />
            <T>Open thread</T>
          </>
        )}
      </span>
    </article>
  );
}

function CardEditor(props: {
  readonly title: string;
  readonly notes: string;
  readonly onCancel: () => void;
  readonly onSave: (title: string, notes: string) => Promise<void>;
}) {
  const gt = useGT();
  const [title, setTitle] = useState(props.title);
  const [notes, setNotes] = useState(props.notes);
  return (
    <form
      className="flex flex-col gap-2 rounded-xl border bg-card p-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) void props.onSave(title.trim(), notes);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") props.onCancel();
      }}
    >
      <Input
        autoFocus
        size="sm"
        value={title}
        maxLength={200}
        aria-label={gt("Card title")}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Textarea
        size="sm"
        value={notes}
        maxLength={4000}
        placeholder={gt("Notes")}
        aria-label={gt("Card notes")}
        onChange={(event) => setNotes(event.target.value)}
      />
      <div className="flex justify-end gap-1">
        <Button size="xs" variant="ghost" type="button" onClick={props.onCancel}>
          <T>Cancel</T>
        </Button>
        <Button size="xs" type="submit" disabled={!title.trim()}>
          <T>Save</T>
        </Button>
      </div>
    </form>
  );
}

function AddCard(props: { readonly onAdd: (title: string) => Promise<void> }) {
  const gt = useGT();
  const [title, setTitle] = useState<string | null>(null);
  if (title === null) {
    return (
      <Button
        size="sm"
        variant="ghost-muted"
        className="m-2 mt-0 justify-start"
        onClick={() => setTitle("")}
      >
        <PlusIcon aria-hidden />
        <T>Add a card</T>
      </Button>
    );
  }
  return (
    <form
      className="m-2 mt-0"
      onSubmit={(event) => {
        event.preventDefault();
        const value = title.trim();
        if (!value) return;
        setTitle("");
        void props.onAdd(value);
      }}
    >
      <Input
        autoFocus
        size="sm"
        value={title}
        maxLength={200}
        placeholder={gt("What needs doing?")}
        aria-label={gt("New card title")}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTitle(null);
        }}
        onBlur={() => {
          if (!title.trim()) setTitle(null);
        }}
      />
    </form>
  );
}
