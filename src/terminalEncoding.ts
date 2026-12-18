import { StringDecoder } from "string_decoder";

export interface PowerShellTerminalScriptOptions {
  visibleCommand: string;
  cwd: string;
  logFile: string;
  exitFile: string;
  pidFile: string;
  commandLine: string;
  quote: (token: string) => string;
}

/**
 * Build the Windows PowerShell wrapper used for managed IMDE commands.
 *
 * Python and PowerShell must agree on the code page of piped native output.
 * On zh-CN Windows and other non-UTF-8 locales, PowerShell otherwise decodes
 * UTF-8 bytes such as "·" (C2 B7) as local code-page characters.
 */
export function buildPowerShellTerminalScript({
  visibleCommand,
  cwd,
  logFile,
  exitFile,
  pidFile,
  commandLine,
  quote,
}: PowerShellTerminalScriptOptions): string {
  const quoteLiteral = (value: string): string => quote(value);
  const logPath = quoteLiteral(logFile);
  return [
    "$ErrorActionPreference = 'Continue'",
    "$__imde_utf8 = [System.Text.UTF8Encoding]::new($false)",
    "[Console]::InputEncoding = $__imde_utf8",
    "[Console]::OutputEncoding = $__imde_utf8",
    "$OutputEncoding = $__imde_utf8",
    "[System.Console]::OutputEncoding = $__imde_utf8",
    "$env:PYTHONIOENCODING = 'utf-8'",
    `Write-Host ${quoteLiteral(`[IMDE] > ${commandLine}`)}`,
    `Set-Location -LiteralPath ${quoteLiteral(cwd)}`,
    `[System.IO.File]::WriteAllText(${quoteLiteral(pidFile)}, [string]$PID)`,
    `[System.IO.File]::WriteAllText(${quoteLiteral(logFile)}, '')`,
    `$__imde_log = [System.IO.StreamWriter]::new(${logPath}, $true, $__imde_utf8)`,
    "try {",
    `  & { ${visibleCommand} 2>&1 } | ForEach-Object {`,
    "    $_ | Out-Host",
    "    $__imde_line = if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.ToString() } else { [string]$_ }",
    "    $__imde_log.WriteLine($__imde_line)",
    "    $__imde_log.Flush()",
    "  }",
    "} finally {",
    "  $__imde_log.Dispose()",
    "}",
    "$__imde_code = if ($null -ne $LASTEXITCODE) { [int]$LASTEXITCODE } elseif ($?) { 0 } else { 1 }",
    `Set-Content -LiteralPath ${quoteLiteral(exitFile)} -Value $__imde_code -Encoding ascii`,
    "",
  ].join("\n");
}

export const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);
export const UTF16LE_BOM = Buffer.from([0xff, 0xfe]);

/**
 * Windows PowerShell 5.1 treats BOM-less UTF-8 script files as the system
 * ANSI code page. Add a UTF-8 BOM when writing scripts that may contain
 * non-ASCII paths or text.
 */
export function encodePowerShellScript(content: string): Buffer {
  return Buffer.concat([UTF8_BOM, Buffer.from(content, "utf8")]);
}

/**
 * Detect the encoding used by a PowerShell log file.
 * New scripts write BOM-less UTF-8 through StreamWriter. Older scripts created
 * by PowerShell 5.1 could write UTF-16LE with a BOM.
 */
export function detectTerminalLogEncoding(sample: Uint8Array): "utf8" | "utf16le" {
  if (sample.length >= 2 && sample[0] === 0xff && sample[1] === 0xfe) {
    return "utf16le";
  }
  return "utf8";
}

/**
 * Incremental decoder for the managed command log file. PowerShell 7 writes
 * UTF-8; Windows PowerShell 5.1 may write UTF-16LE depending on the cmdlet
 * and version used by an older extension. BOM detection keeps reads correct.
 */
export class TerminalLogDecoder {
  private encoding: "utf8" | "utf16le" | undefined;
  private decoder: StringDecoder | undefined;
  private prefix = Buffer.alloc(0);

  write(chunk: Uint8Array): string {
    if (!this.encoding) {
      this.prefix = Buffer.concat([this.prefix, Buffer.from(chunk)]);
      if (this.prefix.length < 3) {
        return "";
      }
      this.encoding = detectTerminalLogEncoding(this.prefix);
      this.decoder = new StringDecoder(this.encoding);
      let bytes = this.prefix;
      this.prefix = Buffer.alloc(0);
      if (this.encoding === "utf16le" && bytes[0] === 0xff && bytes[1] === 0xfe) {
        bytes = bytes.subarray(2);
      } else if (
        this.encoding === "utf8"
        && bytes[0] === 0xef
        && bytes[1] === 0xbb
        && bytes[2] === 0xbf
      ) {
        bytes = bytes.subarray(3);
      }
      return this.decoder.write(bytes);
    }
    return this.decoder!.write(Buffer.from(chunk));
  }

  end(): string {
    if (!this.decoder) {
      const pending = this.prefix;
      this.prefix = Buffer.alloc(0);
      return pending.length > 0 ? pending.toString("utf8") : "";
    }
    return this.decoder.end();
  }
}
