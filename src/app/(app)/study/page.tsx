"use client";

import * as React from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCw,
  Sparkles,
} from "lucide-react";
import {
  DevFixtureBanner,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { studyApi } from "@/lib/api/endpoints";
import type { Flashcard, QuizQuestion, StudyDeck } from "@/lib/api/types";
import { DEV_FIXTURES } from "@/lib/fixtures/dev-fixtures";
import { cn } from "@/lib/utils";

export default function StudyPage() {
  const [decks, setDecks] = React.useState<StudyDeck[]>([]);
  const [activeCards, setActiveCards] = React.useState<Flashcard[]>([]);
  const [cardIndex, setCardIndex] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);

  const [topic, setTopic] = React.useState("");
  const [generating, setGenerating] = React.useState(false);
  const [quiz, setQuiz] = React.useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = React.useState(false);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);
  const [usingFixture, setUsingFixture] = React.useState(false);

  const loadDecks = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setUsingFixture(false);
    try {
      const list = await studyApi.listDecks();
      setDecks(list);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    studyApi
      .listDecks()
      .then((list) => {
        if (active) setDecks(list);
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

  const openDeck = async (deckId: string) => {
    try {
      const cards = await studyApi.getDeckCards(deckId);
      setActiveCards(cards);
      setCardIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(err);
    }
  };

  const handleGenerateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      const deck = await studyApi.generateDeck({ topic: topic.trim(), cardCount: 8 });
      setDecks((prev) => [deck, ...prev]);
      setTopic("");
    } catch (err) {
      setError(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!topic.trim()) return;
    setGenerating(true);
    setError(null);
    setQuizSubmitted(false);
    setAnswers({});
    try {
      const qs = await studyApi.generateQuiz(topic.trim(), 5);
      setQuiz(qs);
    } catch (err) {
      setError(err);
    } finally {
      setGenerating(false);
    }
  };

  const rateCard = async (confidence: Flashcard["confidence"]) => {
    const current = activeCards[cardIndex];
    if (!current) return;
    try {
      await studyApi.updateCardConfidence(current.id, confidence);
      setFlipped(false);
      setCardIndex((i) => (i + 1) % activeCards.length);
    } catch (err) {
      setError(err);
    }
  };

  const currentCard = activeCards[cardIndex];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study Companion, Quizzes & Flashcards"
        description="Generate spaced-repetition flashcards and adaptive quizzes on any subject."
      />

      {usingFixture && <DevFixtureBanner onClear={() => void loadDecks()} />}

      {/* Generator Bar */}
      <Card className="p-5">
        <form onSubmit={handleGenerateDeck} className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full space-y-1.5">
            <Label htmlFor="studyTopic">Topic or Concept</Label>
            <Input
              id="studyTopic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Kubernetes Networking, Behavioral STAR Stories, TypeScript Generics"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button type="submit" variant="gradient" disabled={generating || !topic.trim()}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Flashcards
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleGenerateQuiz}
              disabled={generating || !topic.trim()}
            >
              <HelpCircle className="h-4 w-4" />
              Generate Quiz
            </Button>
          </div>
        </form>
      </Card>

      {loading && <LoadingState cards={3} />}
      {!loading && error != null && (
        <ErrorState
          error={error}
          onRetry={() => void loadDecks()}
          onLoadFixture={() => {
            setDecks(DEV_FIXTURES.studyDecks);
            setUsingFixture(true);
            setError(null);
          }}
        />
      )}

      {!loading && !error && (
        <Tabs defaultValue="decks">
          <TabsList>
            <TabsTrigger value="decks">Flashcard Decks ({decks.length})</TabsTrigger>
            <TabsTrigger value="quiz">Practice Quiz ({quiz.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="decks" className="space-y-6">
            {currentCard && (
              <Card className="border-primary/30 bg-gradient-to-br from-indigo-500/5 to-violet-500/5">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Active Study Session</CardTitle>
                    <CardDescription>
                      Card {cardIndex + 1} of {activeCards.length} · Click card to flip
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setActiveCards([])}>
                    Exit Session
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="w-full min-h-[180px] rounded-2xl border border-border bg-card p-6 text-center shadow-sm transition-all hover:border-primary/40 flex flex-col items-center justify-center gap-3 cursor-pointer"
                  >
                    <Badge variant="outline">{flipped ? "Answer" : "Prompt"}</Badge>
                    <p className="text-lg font-medium max-w-xl">
                      {flipped ? currentCard.back : currentCard.front}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <RotateCw className="h-3 w-3" /> Tap to flip
                    </span>
                  </button>

                  {flipped && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => void rateCard("learning")}>
                        Still Learning
                      </Button>
                      <Button variant="gradient" size="sm" onClick={() => void rateCard("mastered")}>
                        <CheckCircle2 className="h-4 w-4" />
                        Mastered
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {decks.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No study decks yet"
                description="Enter a topic above to generate your first AI flashcard deck."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {decks.map((deck) => {
                  const pct = deck.cardCount
                    ? Math.round((deck.masteredCount / deck.cardCount) * 100)
                    : 0;
                  return (
                    <Card key={deck.id}>
                      <CardHeader>
                        <Badge variant="secondary" className="w-fit">
                          {deck.topic}
                        </Badge>
                        <CardTitle className="mt-2">{deck.title}</CardTitle>
                        <CardDescription>
                          {deck.masteredCount} / {deck.cardCount} cards mastered
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Progress value={pct} />
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => void openDeck(deck.id)}
                        >
                          Study Deck
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="quiz" className="space-y-4">
            {quiz.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title="No active quiz"
                description="Type a topic above and click 'Generate Quiz' to test your mastery."
              />
            ) : (
              <div className="space-y-4">
                {quiz.map((q, idx) => (
                  <Card key={q.id}>
                    <CardHeader>
                      <CardTitle className="text-base">
                        {idx + 1}. {q.question}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx;
                        const isCorrect = q.correctIndex === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={cn(
                              "w-full rounded-xl border p-3 text-left text-sm transition-colors cursor-pointer",
                              !quizSubmitted && selected && "border-primary bg-primary/10",
                              quizSubmitted && isCorrect && "border-emerald-500 bg-emerald-500/10",
                              quizSubmitted && selected && !isCorrect && "border-destructive bg-destructive/10"
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                      {quizSubmitted && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {q.explanation}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
                <Button
                  variant="gradient"
                  onClick={() => setQuizSubmitted(true)}
                  disabled={quizSubmitted}
                >
                  Check Answers
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
