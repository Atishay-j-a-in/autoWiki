import { Pinecone } from '@pinecone-database/pinecone';

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY
});

const INDEX_NAME = 'autowiki';
const MAX_DOCUMENTS_PER_UPSERT = 96;


export async function saveChunks(repo, documents) {
  if (typeof repo !== 'string' || !repo.trim()) {
    throw new TypeError('Repository key must be a non-empty string');
  }
  if (!Array.isArray(documents)) {
    throw new TypeError('Chunks must be an array');
  }

  const namespace = repo.replace("/", "-");
  const index = pinecone.index({ name: INDEX_NAME, namespace });
  const chunkCountsByPath = new Map();
  const pineconeDocuments = documents.map((document, position) => {
    if (
      typeof document?.pageContent !== 'string' ||
      typeof document.metadata?.path !== 'string'
    ) {
      throw new TypeError(`Chunk at position ${position} must have text and a file path`);
    }

    const path = document.metadata.path;
    const chunkNumber = chunkCountsByPath.get(path) ?? 0;
    chunkCountsByPath.set(path, chunkNumber + 1);
    const { loc, ...metadata } = document.metadata;

    return {
      ...metadata,
      ...(loc?.lines
        ? {
            start_line: loc.lines.from,
            end_line: loc.lines.to
          }
        : {}),
      _id: `${path}:${chunkNumber}`,
      chunk_text: document.pageContent,
    };
  });

  for (let start = 0; start < pineconeDocuments.length; start += MAX_DOCUMENTS_PER_UPSERT) {
    await index.documents.upsert({
      documents: pineconeDocuments.slice(start, start + MAX_DOCUMENTS_PER_UPSERT)
    });
  }

  return { upsertedCount: pineconeDocuments.length };
}

export async function search(query, repo) {
  if (typeof repo !== 'string' || !repo.trim()) {
    throw new TypeError('Repository key must be a non-empty string');
  }
  const namespace = repo.replace("/", "-");
  const index = pinecone.index({ name: INDEX_NAME, namespace });
  const { matches = [] } = await index.documents.search({
    topK: 5,
    scoreBy: [{ type: 'embed', fields: ['chunk_text'], query }],
    includeFields: ['chunk_text', 'path', 'repo', 'start_line', 'end_line']
  });

  return matches.map((match) => ({
    id: match._id,
    pageContent: match.chunk_text,
    metadata: {
      path: match.path,
      repo: match.repo,
      start_line: match.start_line,
      end_line: match.end_line
    },
    score: match._score
  }));
}