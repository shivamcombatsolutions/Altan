import { Helmet } from 'react-helmet-async';
// sections
import { ProjectListView } from '../../../sections/projects';

// ----------------------------------------------------------------------

export default function ProjectListPage() {
  return (
    <>
      <Helmet>
        <title>Dashboard | Project List</title>
        <meta name="description" content="Manage your stormwater engineering projects" />
      </Helmet>

      <ProjectListView />
    </>
  );
}