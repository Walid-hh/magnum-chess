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
A notable historical or master-level game included in an Opening Course to demonstrate the opening's Plan in practice.
_Avoid_: Example game, Sample game

**Learn Mode**:
The guided study view of an Opening Course where the player steps through a Line's move-by-move explanations, board arrows, Plan, and Model Game.
_Avoid_: Study mode, Tutorial

**Drill Mode**:
The active-recall practice view of an Opening Course where the app plays the opponent's moves and prompts the player to play their side's moves from memory.
_Avoid_: Quiz mode, Practice mode

### Game Analysis & Sparring

**Game Review**:
A Stockfish-powered full-game evaluation that classifies each played move and surfaces mistakes for retraining.
_Avoid_: Report, Audit

**Move Classification**:
A label assigned to each move in a Game Review: `Book`, `Brilliant`, `Best`, `Good`, `Inaccuracy`, `Mistake`, `Miss`, or `Blunder`.
_Avoid_: Move grade, Move rating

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
The 3-tier progressive hint sequence in Puzzle Mode (Concept → Piece → Move) that guides the player without immediately spoiling the solution.
_Avoid_: Clue system, Assist

### Cross-Cutting

**Skill Level**:
A coarse proficiency tier (Beginner, Intermediate, Advanced) attached to Opening Courses, Puzzles, and Bots to match training content to the player.
_Avoid_: Difficulty, Rank, Elo tier

**Training Hub**:
The landing workspace summarizing local progress across Opening Courses, Puzzles, recent Game Reviews, and quick-launch Bot sparring.
_Avoid_: Dashboard, Home page
