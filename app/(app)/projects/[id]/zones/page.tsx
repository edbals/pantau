import PreviewFrame from '@/components/shell/preview-frame'
import MapView from '@/components/views/map-view'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <PreviewFrame>
      <div className="absolute inset-0">
        <MapView projectId={id} />
      </div>
    </PreviewFrame>
  )
}
