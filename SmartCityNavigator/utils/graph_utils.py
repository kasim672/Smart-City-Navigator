import csv
# To implement graph algorithms from scratch, you would typically use a library like NetworkX.
# You would install it via: pip install networkx
import networkx as nx

def create_graph_from_csv(file_path):
    """
    Reads the city_graph.csv file and builds a graph representation.

    This function uses the NetworkX library to create a powerful and flexible
    graph object from our static CSV data. Each row in the CSV becomes an
    edge in the graph, with the 'distance_km' as the weight of the edge.

    Args:
        file_path (str): The path to the city_graph.csv file.

    Returns:
        networkx.Graph: A graph object representing the city's road network.
    """
    G = nx.Graph()
    try:
        with open(file_path, mode='r', encoding='utf-8') as infile:
            reader = csv.DictReader(infile)
            for row in reader:
                start_node = row['start_node']
                end_node = row['end_node']
                # The weight of the edge is the distance, crucial for shortest path algorithms.
                weight = float(row['distance_km'])
                
                G.add_edge(start_node, end_node, weight=weight)
                
    except FileNotFoundError:
        print(f"Error: The file at {file_path} was not found.")
        return None
    except Exception as e:
        print(f"An error occurred: {e}")
        return None
        
    return G

def find_shortest_path_dijkstra(graph, start_node, end_node):
    """
    Finds the shortest path between two nodes using Dijkstra's algorithm.

    This function leverages NetworkX's built-in implementation of Dijkstra's algorithm,
    which is highly optimized for finding the shortest path in a weighted graph.

    Args:
        graph (networkx.Graph): The graph object of the city.
        start_node (str): The starting intersection (node).
        end_node (str): The destination intersection (node).

    Returns:
        list: A list of nodes representing the shortest path, or None if no path exists.
    """
    try:
        # The 'weight' parameter tells Dijkstra's to use the edge distances we defined.
        path = nx.dijkstra_path(graph, source=start_node, target=end_node, weight='weight')
        return path
    except nx.NetworkXNoPath:
        print(f"No path could be found between {start_node} and {end_node}.")
        return None
    except nx.NodeNotFound as e:
        print(f"Error: {e}")
        return None


if __name__ == '__main__':
    # --- Example Usage ---
    # This block demonstrates how you would use the functions if running this file directly.
    # In our main application, these functions would be imported and used by app.py.
    
    # Path to the data file, assuming it's in a sibling 'data' directory.
    csv_file_path = '../data/city_graph.csv'
    
    city_graph = create_graph_from_csv(csv_file_path)
    
    if city_graph:
        print("Graph created successfully!")
        print(f"Nodes: {city_graph.nodes()}")
        print(f"Edges: {city_graph.edges(data=True)}")
        
        # Example: Find the shortest path from node 'A' to 'E'
        start = 'A'
        end = 'E'
        shortest_path = find_shortest_path_dijkstra(city_graph, start, end)
        
        if shortest_path:
            print(f"\nShortest path from {start} to {end}: {' -> '.join(shortest_path)}")
