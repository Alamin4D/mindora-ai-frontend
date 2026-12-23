
"use client";

import * as React from "react";
import {
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { documentsApi } from "@/lib/api/endpoints";
import type {
  DocumentItem,
  DocumentSearchResult,
} from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

function extractArray<T>(
  response: unknown,
  keys: string[],
): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  const obj = response as Record<string, unknown>;

  for (const key of keys) {
    if (Array.isArray(obj[key])) {
      return obj[key] as T[];
    }
  }

  if (obj.data !== undefined) {
    return extractArray<T>(obj.data, keys);
  }

  if (obj.result !== undefined) {
    return extractArray<T>(obj.result, keys);
  }

  return [];
}

function extractDocument(
  response: unknown,
): DocumentItem | null {
  if (!response || typeof response !== "object") {
    return null;
  }

  const obj = response as Record<string, unknown>;

  if (
    typeof obj.id === "string" &&
    typeof obj.title === "string"
  ) {
    return response as DocumentItem;
  }

  for (const key of ["document", "doc", "data", "result"]) {
    if (obj[key] !== undefined) {
      const document = extractDocument(obj[key]);

      if (document) {
        return document;
      }
    }
  }

  return null;
}

export default function DocumentsPage() {
  const [docs, setDocs] = React.useState<DocumentItem[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] =
    React.useState<DocumentSearchResult[] | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [searching, setSearching] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);

  const [open, setOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newContent, setNewContent] = React.useState("");
  const [newTags, setNewTags] = React.useState("");

  const loadDocs = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response: unknown = await documentsApi.list();

      setDocs(
        extractArray<DocumentItem>(response, [
          "documents",
          "docs",
          "items",
        ]),
      );
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const handleSearch = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    const query = searchQuery.trim();

    if (!query) {
      setSearchResults(null);
      setError(null);
      return;
    }

    setSearching(true);
    setError(null);

    try {
      const response: unknown = await documentsApi.search(query);

      setSearchResults(
        extractArray<DocumentSearchResult>(response, [
          "results",
          "matches",
          "documents",
          "items",
        ]),
      );
    } catch (err) {
      setError(err);
    } finally {
      setSearching(false);
    }
  };

  const handleCreate = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    const title = newTitle.trim();
    const content = newContent.trim();

    if (!title || !content || saving) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response: unknown = await documentsApi.create({
        title,
        content,
        fileType: "note",
        tags: newTags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      const created = extractDocument(response);

      if (created) {
        setDocs((previous) => [
          created,
          ...previous.filter((doc) => doc.id !== created.id),
        ]);
      } else {
        // Reload the list if the API returns an unexpected
        // create-response shape.
        await loadDocs();
      }

      setNewTitle("");
      setNewContent("");
      setNewTags("");
      setOpen(false);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);

    try {
      await documentsApi.delete(id);

      setDocs((previous) =>
        previous.filter((document) => document.id !== id),
      );
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Library & AI Search"
        description="Store notes, specs, and career documents and query them with semantic AI search."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="gradient" size="sm">
                <Plus className="h-4 w-4" />
                Add Document
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Knowledge Document</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleCreate} className="space-y-4">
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
                  <Label htmlFor="docTags">
                    Tags (comma separated)
                  </Label>
                  <Input
                    id="docTags"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="architecture, q1, backend"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="docContent">Content</Label>
                  <Textarea
                    id="docContent"
                    rows={6}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Paste markdown, meeting notes, or reference text..."
                    required
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    variant="gradient"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save to Library"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="p-4">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ask a semantic question across your documents..."
              className="pl-9"
            />
          </div>

          <Button type="submit" variant="default" disabled={searching}>
            <Sparkles className="h-4 w-4" />
            {searching ? "Searching..." : "AI Search"}
          </Button>

          {searchResults !== null && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSearchResults(null);
                setSearchQuery("");
                setError(null);
              }}
            >
              Clear
            </Button>
          )}
        </form>
      </Card>

      {loading && <LoadingState cards={3} />}

      {!loading && error != null && (
        <ErrorState
          error={error}
          onRetry={() => void loadDocs()}
        />
      )}

      {!loading && error == null && searchResults !== null && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">
            AI Search Matches ({searchResults.length})
          </h2>

          {searchResults.length === 0 ? (
            <EmptyState
              title="No matching passages"
              description="Try broadening your search query."
            />
          ) : (
            searchResults.map((hit, index) => (
              <Card
                key={`${hit.documentId}-${index}`}
                className="p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">
                    {hit.title}
                  </h3>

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

      {!loading && error == null && searchResults === null && (
        <>
          {docs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Your Document Library is empty"
              description="Add notes, specs, or reference materials to index them for AI search."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {docs.map((doc) => (
                <Card
                  key={doc.id}
                  className="flex flex-col justify-between"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">
                        {doc.fileType}
                      </Badge>

                      <button
                        type="button"
                        onClick={() => void handleDelete(doc.id)}
                        className="cursor-pointer text-muted-foreground hover:text-destructive"
                        aria-label="Delete document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <CardTitle className="mt-2 text-base">
                      {doc.title}
                    </CardTitle>

                    <CardDescription>
                      Added {formatDate(doc.uploadedAt)}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {doc.summary && (
                      <p className="line-clamp-3 text-xs text-muted-foreground">
                        {doc.summary}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {(Array.isArray(doc.tags) ? doc.tags : []).map(
                        (tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ),
                      )}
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
