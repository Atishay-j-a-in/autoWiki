import { Octokit } from "@octokit/rest"

const SKIP_DIRS = [
    "node_modules",
    ".git",
    "dist",
    "build",
    "out",
    "coverage",
    ".cache",
    ".next",
    "vendor",
    "target",
    "__pycache__",
    ".gradle"
]

const SKIP_EXTENSIONS = new Set([
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".svg",
    ".webp",
    ".avif",
    ".ico",
    ".bmp",
    ".tif",
    ".tiff",
    ".mp3",
    ".wav",
    ".ogg",
    ".flac",
    ".mp4",
    ".mov",
    ".avi",
    ".mkv",
    ".webm",
    ".woff",
    ".woff2",
    ".ttf",
    ".otf",
    ".eot",
    ".zip",
    ".tar",
    ".gz",
    ".bz2",
    ".xz",
    ".7z",
    ".rar",
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".ppt",
    ".pptx",
    ".exe",
    ".dll",
    ".so",
    ".dylib",
    ".bin",
    ".wasm",
    ".o",
    ".a",
    ".class",
    ".jar",
    ".war",
    ".pyc",
    ".pyo",
    ".db",
    ".sqlite",
    ".sqlite3",
    ".map",
])

const SKIP_FILES = new Set([
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "cargo.lock",
    "gemfile.lock",
])

const MAX_FILE_SIZE_BYTES = 1024 * 1024

export function shouldSkipFile(filePath, size) {
    if (typeof filePath !== "string" || typeof size !== "number" || !Number.isFinite(size) || size < 0) {
        return true
    }

    const pathParts = filePath.replace(/\\/g, "/").split("/")
    const fileName = pathParts[pathParts.length - 1].toLowerCase()
    const extension = fileName.slice(fileName.lastIndexOf(".")).toLowerCase()

    return (
        size > MAX_FILE_SIZE_BYTES ||
        pathParts.some((part) => SKIP_DIRS.includes(part.toLowerCase())) ||
        SKIP_FILES.has(fileName) ||
        SKIP_EXTENSIONS.has(extension)
    )
}

//returns an object with owner, repo, and repokey properties from repo url
export function parseRepo(input) {
    if (typeof input !== "string" || !input.trim()) {
        throw new TypeError("Repository must be a non-empty string")
    }

    const value = input.trim()
    let segments

    if (/^https?:\/\//i.test(value)) {
        let url
        try {
            url = new URL(value)
        } catch {
            throw new TypeError("Repository URL is invalid")
        }

        if (url.hostname !== "github.com") {
            throw new TypeError("Repository URL must use github.com")
        }

        segments = url.pathname.split("/").filter(Boolean).slice(0, 2)
    } else {
        segments = value.replace(/^\/+|\/+$/g, "").split("/")
    }

    if (segments.length !== 2 || segments.some((segment) => !segment)) {
        throw new TypeError("Repository must be provided as owner/repo or a GitHub URL")
    }

    const [owner, rawRepo] = segments
    const repo = rawRepo.replace(/\.git$/i, "")
    if (!repo) {
        throw new TypeError("Repository name is missing")
    }

    return { owner, repo, repokey: `${owner}/${repo}` }
}

export async function fetchRepoFiles(token , owner, repo) {
    const octokit = new Octokit({ auth: token })
    
    const {data:repoInfo} = await octokit.rest.repos.get({
        owner,
        repo
    }).catch((error) => {
        throw new Error(`Failed to fetch repository info: ${error.message}`)
    })

    const {data:tree} = await octokit.rest.git.getTree({
        owner,
        repo,
        tree_sha: repoInfo.default_branch,
        recursive: "true" // to fetch all files in the repository
    })

    const files = [];

    for( const item of tree.tree) {
        if(item.type !== "blob" || shouldSkipFile(item.path, item.size)) {
            continue
        }
        const {data:blob} = await octokit.rest.git.getBlob({
            owner,
            repo,
            file_sha: item.sha
        })
        files.push({
            path: item.path,
            content: Buffer.from(blob.content, "base64").toString("utf-8")
        })

        if(files.length >= 200) {
            break
        }
    }

    return files
}