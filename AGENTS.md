
- Every request to Wikipedia or Wikimedia (data and pictures) goes through `expo/lib/wikipedia.ts` headers: phones' default user agent is refused. Resolve Commons files to `upload.wikimedia.org` addresses in batches through the API; never load `Special:FilePath` per picture, which is rate-limited.
- Match highlights are found with YouTube's keyless search from the phone (`expo/lib/highlights.ts`); browsers are refused by YouTube, so Quick view cannot find videos without a stand-in.
