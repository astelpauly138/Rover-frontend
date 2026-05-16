import { useCallback } from 'react';
import { FolderOpen, Plus } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { Project } from '../../types/project-studio';
import { ProjectCard } from './ProjectCard';
import {
  useProjects,
  useCreateProject,
  useDeleteProject,
} from '../../hooks/queries/use-projects';

interface ProjectStudioDashboardProps {
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onEditProject: (id: string) => void;
  onReselectDocuments: (id: string) => void;
}

export function ProjectStudioDashboard({
  onNewProject,
  onOpenProject,
  onEditProject,
  onReselectDocuments,
}: ProjectStudioDashboardProps) {
  const { data: projects = [], isLoading } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  // Note: 'refresh' is no longer needed — React Query auto-revalidates and
  // mutations invalidate the cache on success.

  const handleDuplicate = useCallback((id: string) => {
    const source = projects.find((p) => p.id === id);
    if (!source) return;
    createProject.mutate({
      name           : `${source.name} (Copy)`,
      clientName     : source.clientName,
      referenceTag   : source.referenceTag,
      status         : 'draft',
      wizardData     : source.wizardData,
      selectedOutputs: [],
      totalUnlocked  : source.totalUnlocked,
    });
  }, [projects, createProject]);

  const handleDelete = useCallback((id: string) => {
    deleteProject.mutate(id);
  }, [deleteProject]);

  return (
    <div className="flex flex-col h-full px-6 py-5">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="text-[22px] font-bold tracking-tight"
            style={{ color: 'var(--rover-text)' }}
          >
            Project Studio
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--rover-text-secondary)' }}>
            Manage your automation project documents
          </p>
        </div>

        <button
          onClick={onNewProject}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium transition-colors"
          style={{ background: '#ff6b35', color: '#fff' }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = '#ff8555')
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = '#ff6b35')
          }
        >
          <Plus size={14} />
          New Project
        </button>
      </div>

      {/* Content */}
      {projects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'var(--rover-glass)', border: '1px solid var(--rover-glass-border)' }}
          >
            <FolderOpen size={28} style={{ color: 'var(--rover-text-tertiary)' }} />
          </div>
          <div className="text-center">
            <p
              className="text-[15px] font-semibold"
              style={{ color: 'var(--rover-text)' }}
            >
              No projects yet
            </p>
            <p className="text-[12px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
              Create your first project to start generating automation documents
            </p>
          </div>
          <button
            onClick={onNewProject}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-medium transition-colors mt-1"
            style={{ background: '#ff6b35', color: '#fff' }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = '#ff8555')
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = '#ff6b35')
            }
          >
            <Plus size={14} />
            Start your first project
          </button>
        </div>
      ) : (
        <>
          {/* Stats row */}
          <div className="flex items-center gap-3 mb-5">
            {[
              { label: 'Total Projects', value: projects.length },
              {
                label: 'In Progress',
                value: projects.filter((p) => p.status === 'in_progress').length,
              },
              {
                label: 'Complete',
                value: projects.filter((p) => p.status === 'complete').length,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl px-4 py-2.5"
                style={glassCardStyle}
              >
                <p
                  className="text-[16px] font-semibold leading-none"
                  style={{ color: 'var(--rover-text)' }}
                >
                  {stat.value}
                </p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onOpen={onOpenProject}
                  onEdit={onEditProject}
                  onReselectDocuments={onReselectDocuments}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
