# Magnum-Chess

A local-first, training-first interactive chess web application focused on game analysis, structured opening courses, tactical puzzles, and bot sparring.

## Language

### Opening Training

**Opening Catalog**:
The curated collection of Opening Courses shipped with the application, organized by side (White or Black) and target Skill Level.
_Avoid_: Repertoire, Library

**Opening Course**:
A structured curriculum for a single chess opening containing its strategic Plan, popular Lines with move-by-move explanations, a target Skill Level, and a Model Game.
_Avoid_: Repertoire, Guide, Module

**Line**:
A specific move sequence (mainline or variation) inside an Opening Course where each move carries an explanation of its purpose.
_Avoid_: Branch, Path, Sequence

**Plan**:
The overarching strategic ideas, typical pawn structures, and middlegame goals behind an Opening Course.
_Avoid_: Strategy summary, Overview

**Model Game**:
A notable historical or master-level game included in an Opening Course or Checkmate Pattern to demonstrate its Plan or mating mechanism in practice.
_Avoid_: Example game, Sample game

**Learn Mode**:
The guided study view of an Opening Course or Checkmate Pattern where the player steps through annotated moves, board arrows, strategic or tactical explanations, and a Model Game.
_Avoid_: Study mode, Tutorial

**Drill Mode**:
The active-recall practice view of an Opening Course or Checkmate Pattern where the player executes the target moves or checkmate sequence on the board against opponent replies.
_Avoid_: Quiz mode, Practice mode

**Opening Move Quiz**:
A 4-choice multiple-choice mode in an Opening Course that displays a key move from the opening and asks the player to identify the strategic or tactical idea behind it.
_Avoid_: Trivia, Concept test, Drill quiz

### Game Analysis & Sparring

**Game Review**:
A Stockfish-powered full-game evaluation that classifies each played move and surfaces mistakes for retraining.
_Avoid_: Report, Audit

**Move Classification**:
A label assigned to a played move in a Game Review or live analysis: `Book`, `Brilliant`, `Best`, `Good`, `Inaccuracy`, `Mistake`, `Miss`, or `Blunder`.
_Avoid_: Move grade, Move rating, Quality badge

**Retry Drill**:
An interactive training loop generated from a Game Review that resets the board to positions where the player made a Mistake or Blunder so they can find a stronger move.
_Avoid_: Quiz, Replay

**Bot**:
An open-source chess engine opponent configured to play at a specific Skill Level for sparring or playing out positions.
_Avoid_: AI, Computer

### Puzzle Training

**Puzzle**:
A tactical position with a forced winning or saving move sequence, tagged by tactical Theme and Skill Level.
_Avoid_: Problem, Exercise

**Hint Ladder**:
The 3-tier progressive hint sequence (Concept → Piece → Move) used in Puzzle Mode and Checkmate Pattern Drill Mode to guide the player without immediately spoiling the solution.
_Avoid_: Clue system, Assist

### Checkmate Pattern Training

**Checkmate Catalog**:
The curated collection of Checkmate Patterns shipped with the application, organized by mating category and target Skill Level.
_Avoid_: Mate Library, Pattern List

**Checkmate Pattern**:
A named, recurring checkmate geometry and mechanism containing its tactical explanation (how and why it works, plus defense), an annotated walkthrough, optional Model Game, and playable practice positions.
_Avoid_: Mate Course, Mating Motif, Checkmate Guide

### Cross-Cutting

**Skill Level**:
A coarse proficiency tier (Beginner, Intermediate, Advanced) attached to Opening Courses, Checkmate Patterns, Puzzles, and Bots to match training content to the player.
_Avoid_: Difficulty, Rank, Elo tier

**Training Hub**:
The landing workspace summarizing local progress across Opening Courses, Checkmate Patterns, Puzzles, recent Game Reviews, and quick-launch Bot sparring.
_Avoid_: Dashboard, Home page

### Appearance & Theming

**App Theme**:
A named visual palette for the application's chrome, surfaces, and accent colors, supporting both Dark and Light Color Modes and pairing with a default Board Theme.
_Avoid_: Skin, Preset, Style

**Color Mode**:
The light or dark polarity (`Light` or `Dark`) applied to the active App Theme.
_Avoid_: Theme, Brightness mode

**Board Theme**:
The color palette and frame styling applied to the chessboard squares, highlights, and coordinates, configurable independently of the App Theme.
_Avoid_: Board skin, Square theme

**Piece Set**:
The visual design style of the chess pieces rendered on the board, configurable independently of the App Theme and Board Theme.
_Avoid_: Piece pack, Chess font, Sprites
