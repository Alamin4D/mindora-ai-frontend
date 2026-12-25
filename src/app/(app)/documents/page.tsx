"use client";

import * as React from "react";
import {
  FileText,
  Loader2,
  MessageSquareText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { MarkdownContent } from "@/components/shared/markdown-content";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { documentsApi } from "@/lib/api/endpoints";
import type {
  DocumentItem,
  DocumentSearchResult,
  RagQueryResponse,
} from "@/lib/api/types";
import { cn, formatDate } from "@/lib/utils";

export default function DocumentsPage() {
  const [docs, setDocs] = React.useState<DocumentItem[]>([]);
  const [queryMode, setQueryMode] = React.useState<"rag" | "search">("rag");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<
    DocumentSearchResult[] | null
  >(null);
  const [ragResult, setRagResult] = React.useState<RagQueryResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [searching, setSearching] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);

  const [open, setOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newContent, setNewContent] = React.useState("");
  const [newTags, setNewTags] = React.useState("");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const loadDocs = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await documentsApi.list();
      setDocs(list);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    documentsApi
      .list()
      .then((list) => {
        if (active) setDocs(list);
      })
      .catch((err) => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setRagResult(null);
      return;
    }
    setSearching(true);
    setError(null);
    try {
      if (queryMode === "rag") {
        setSearchResults(null);
        const res = await documentsApi.queryRag({ question: q, topK: 5 });
        setRagResult(res);
      } else {
        setRagResult(null);
        const res = await documentsApi.search(q);
        setSearchResults(res);
      }
    } catch (err) {
      setError(err);
    } finally {
      setSearching(false);
    }
  };

  const handleCreateText = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (newContent.trim().length < 10) {
      setFormError("Content must be at least 10 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await documentsApi.create({
        title: newTitle.trim(),
        content: newContent.trim(),
        fileType: "note",
        tags: newTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setDocs((prev) => [created, ...prev]);
      setNewTitle("");
      setNewContent("");
      setNewTags("");
      setOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to index document."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedFile) {
      setFormError("Please select a file (.pdf, .txt, .md, .json, .csv).");
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (uploadTitle.trim()) {
        formData.append("title", uploadTitle.trim());
      }
      const created = await documentsApi.uploadFile(formData);
      setDocs((prev) => [created, ...prev]);
      setSelectedFile(null);
      setUploadTitle("");
      setOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload file."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await documentsApi.delete(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Library & AI RAG"
        description="Upload files or notes, index them into embeddings, and ask grounded AI questions with citations."
        actions={
          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              setFormError(null);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="gradient" size="sm">
                <Plus className="h-4 w-4" />
                Add Document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Knowledge Document</DialogTitle>
                <DialogDescription>
                  Upload a file or paste text to index it for semantic search & RAG.
                </DialogDescription>
              </DialogHeader>

              {formError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {formError}
                </div>
              )}

              <Tabs defaultValue="upload">
                <TabsList className="w-full">
                  <TabsTrigger value="upload" className="flex-1">
                    <Upload className="h-3.5 w-3.5 mr-1.5" />
                    Upload File
                  </TabsTrigger>
                  <TabsTrigger value="text" className="flex-1">
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Paste Text
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="upload">
                  <form onSubmit={handleUploadFile} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="uploadTitle">Title (optional)</Label>
                      <Input
                        id="uploadTitle"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="Defaults to filename"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="docFile">
                        File (.pdf, .txt, .md, .json, .csv)
                      </Label>
                      <Input
                        id="docFile"
                        type="file"
                        accept=".pdf,.txt,.md,.json,.csv"
                        onChange={(e) =>
                          setSelectedFile(e.target.files?.[0] ?? null)
                        }
                        required
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" variant="gradient" disabled={submitting}>
                        {submitting && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Upload & Index
                      </Button>
                    </DialogFooter>
                  </form>
                </TabsContent>

                <TabsContent value="text">
                  <form onSubmit={handleCreateText} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="docTitle">Title</Label>
                      <Input
                        id="docTitle"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. Q1 Product Architecture Notes"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="docTags">Tags (comma separated)</Label>
                      <Input
                        id="docTags"
                        value={newTags}
                        onChange={(e) => setNewTags(e.target.value)}
                        placeholder="architecture, q1, backend"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="docContent">Content (min 10 chars)</Label>
                      <Textarea
                        id="docContent"
                        rows={5}
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        placeholder="Paste markdown, meeting notes, or reference text..."
                        required
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" variant="gradient" disabled={submitting}>
                        {submitting && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Save & Index
                      </Button>
                    </DialogFooter>
                  </form>
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
        }
      />

      {/* RAG / Semantic Search Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQueryMode("rag")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              queryMode === "rag"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            Ask AI (RAG Q&A)
          </button>
          <button
            type="button"
            onClick={() => setQueryMode("search")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              queryMode === "search"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Search className="h-3.5 w-3.5" />
            Semantic Chunk Search
          </button>
        </div>

        <form onSubmit={handleQuerySubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                queryMode === "rag"
                  ? "Ask a question grounded in your documents..."
                  : "Search passages by semantic meaning..."
              }
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="default" disabled={searching}>
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {queryMode === "rag" ? "Ask AI" : "Search"}
          </Button>
          {(searchResults || ragResult) && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSearchResults(null);
                setRagResult(null);
                setSearchQuery("");
              }}
            >
              Clear
            </Button>
          )}
        </form>
      </Card>

      {loading && <LoadingState cards={3} />}
      {!loading && error != null && (
        <ErrorState error={error} onRetry={() => void loadDocs()} />
      )}

      {/* RAG Answer */}
      {!loading && !error && ragResult && (
        <Card className="border-primary/25 bg-gradient-to-br from-indigo-500/[0.04] to-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Grounded AI Answer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <MarkdownContent content={ragResult.answer} />
            {ragResult.citations.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Citations ({ragResult.citations.length})
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ragResult.citations.map((c) => (
                    <div
                      key={`${c.documentId}-${c.chunkIndex}`}
                      className="rounded-xl border border-border/70 bg-background/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span className="truncate">
                          [Source {c.sourceNumber}] {c.title}
                        </span>
                        <Badge variant="outline">
                          {Math.round(c.similarity * 100)}%
                        </Badge>
                      </div>
                      <p className="mt-1 text-muted-foreground line-clamp-2">
                        {c.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Semantic Search Results */}
      {!loading && !error && searchResults && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">
            Semantic Chunk Matches ({searchResults.length})
          </h2>
          {searchResults.length === 0 ? (
            <EmptyState
              title="No matching passages"
              description="Try broadening your search query."
            />
          ) : (
            searchResults.map((hit, i) => (
              <Card key={`${hit.documentId}-${i}`} className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{hit.title}</h3>
                  <Badge variant="success">
                    {Math.round(hit.relevanceScore * 100)}% match
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {hit.snippet}
                </p>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Document Library Grid */}
      {!loading && !error && !searchResults && !ragResult && (
        <>
          {docs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Your Document Library is empty"
              description="Upload PDFs, markdown files, or notes to index them for AI search and RAG Q&A."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {docs.map((doc) => (
                <Card key={doc.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{doc.fileType}</Badge>
                      <button
                        type="button"
                        onClick={() => void handleDelete(doc.id)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Delete document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <CardTitle className="mt-2 text-base">{doc.title}</CardTitle>
                    <CardDescription>
                      Added {formatDate(doc.uploadedAt)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {doc.summary && (
                      <p className="text-xs text-muted-foreground line-clamp-3">
                        {doc.summary}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {doc.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
