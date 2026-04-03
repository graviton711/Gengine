# Lessons Learned: JARVIS Window Positioning Bug

## 1. Window Sizing Threshold (Threshold Check)
- **Rule**: Always define clear constants for UI modes and ensure transition logic thresholds are non-overlapping.
- **Why**: Using a threshold that was too low (`newWidth > 120`) made the system think the Ball (160x160) was the Chat (400x620), preventing the "return-to-home" logic.
- **How to apply**: Set thresholds in the middle of two distinct states (e.g., `newWidth > 300` when states are 160 and 400).

## 2. Home Position vs. Active Position
- **Rule**: For floating UIs, always preserve the user-set "Home" coordinate and ignore temporary "Active" offsets during mode transitions.
- **Why**: Attempted complex "center-preserving" logic caused jumping because the chat window was often "pushed" by the OS to stay on screen.
- **How to apply**: Use dedicated `homeX/Y` variables that ONLY update when the user manually drags the "base" UI. Snap back absolutely on close.

## 3. Windows DPI Scaling & Coordinate Precision
- **Rule**: Never trust raw float coordinates from the OS in Electron; always round to integer logical pixels.
- **Why**: Windows 10/11 Scaling (125%, 150%) can cause `getBounds()` to return fractional pixels, leading to "pixel jumping".
- **How to apply**: Use `getPosition()` for frameless windows and always wrap coordinates in `Math.round()` before calling `setBounds`.
