# Security

Research Atlas processes text locally and validates imports, but it is not a secure vault. Browser storage and exported files are unencrypted. A compromised browser, extension, device, or hosting origin can expose data.

Do not publish real private workspace files in an issue. Report a concern using GitHub private vulnerability reporting when the repository has it enabled. If that channel is unavailable, open an issue containing only a general description and ask for a private contact method; do not include exploitable details or sensitive data.

Current protections include an explicit local save action, source-URL scheme checks, size and schema limits, text-node rendering, Markdown escaping, and a restricted local static server. These controls do not verify the truth of sources or protect against malicious sites the user chooses to visit.
