export async function upload(send, file) {
  const response = await send(file);
  if (!response.ok) throw new Error(`upload failed: ${response.status}`);
  return response;
}
