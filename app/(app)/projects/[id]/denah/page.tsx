import PreviewFrame from '@/components/shell/preview-frame'
import DenahView from '@/components/views/denah-view'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <PreviewFrame>
      <div className="absolute inset-0">
        <DenahView projectId={id} />
      </div>
    </PreviewFrame>
  )
}
