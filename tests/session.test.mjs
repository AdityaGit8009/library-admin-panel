import assert from "node:assert/strict"
import test from "node:test"
import { readLibrarySession } from "../lib/library/session.ts"

test("a saved empty collection stays empty across reloads", () => {
  const records = { books: [], members: [], loans: [] }
  assert.deepEqual(readLibrarySession(JSON.stringify({ version: 1, records })), records)
})

test("malformed records and unknown versions fall back to sample data", () => {
  for (const value of [null, "{", '{"version":2}', '{"version":1,"records":{"books":[{}],"members":[],"loans":[]}}']) {
    assert.equal(readLibrarySession(value), undefined)
  }
})

test("older loans retain their record links after ISBN or email edits", () => {
  const book = {
    id: 1, title: "A book", author: "An author", isbn: "978-0-306-40615-7",
    category: "Science", status: "borrowed", copies: 1, publishedYear: 2000,
  }
  const member = {
    id: 2, name: "A member", email: "member@example.test", phone: "", avatar: "",
    membershipType: "standard", joinDate: "2026-01-01", status: "active",
  }
  const older = {
    id: 3,
    book: { title: book.title, author: book.author, isbn: "9780306406157" },
    member: { name: member.name, email: "MEMBER@example.test", avatar: "" },
    loanDate: "2026-10-01", dueDate: "2026-10-21", returnDate: null, status: "active",
  }
  const read = (records) => readLibrarySession(JSON.stringify({ version: 1, records }))
  const records = read({ books: [book], members: [member], loans: [older] })

  const edited = read({
    books: [{ ...book, isbn: "9780140328721" }],
    members: [{ ...member, email: "new@example.test" }],
    loans: records.loans,
  })
  assert.equal(edited.loans[0].bookId, book.id)
  assert.equal(edited.loans[0].memberId, member.id)

  const ambiguous = read({
    books: [book, { ...book, id: 4 }],
    members: [],
    loans: [older, { ...older, id: 5, bookId: 4 }],
  })
  assert.equal(ambiguous.loans[0].bookId, undefined)
  assert.equal(ambiguous.loans[0].memberId, undefined)
  assert.equal(ambiguous.loans[1].bookId, 4)
})
